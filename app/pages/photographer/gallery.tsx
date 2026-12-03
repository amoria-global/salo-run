"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import localforage from 'localforage';
import Sidebar from '../../components/sidebar';
import Topbar from '../../components/topbar';
import Image from 'next/image';
import { useTheme } from '../../context/ThemeContext';
import { dashboardAuthFetch } from '../../providers/AuthProvider';
import { getApiUrl, normalizeImageUrl } from '@/lib/api';
import { guardImageInput } from '../../lib/imageQuality';

// Configure localforage for gallery album form data
const galleryFormStorage = localforage.createInstance({
  name: 'connekt-dashboard',
  storeName: 'gallery_album_draft'
});

// Storage key for the add album form
const ADD_ALBUM_FORM_KEY = 'add_album_form_draft';

// Interface for saved album form data
interface AddAlbumFormData {
  uploadTitle: string;
  uploadCategory: string;
  uploadClientId: string;
  uploadDescription: string;
  uploadFeatured: boolean;
  uploadShared: boolean;
  selectedCoverIndex: number;
  uploadedImagePreviews: string[];
  userType: 'photographer' | 'client';
  savedAt: number;
}

// Icons
const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? '#F20C8F' : 'none'} xmlns="http://www.w3.org/2000/svg">
    <path d="M20.84 4.61C20.3292 4.09924 19.7228 3.6929 19.0554 3.41524C18.3879 3.13757 17.6725 2.99414 16.95 2.99414C16.2275 2.99414 15.5121 3.13757 14.8446 3.41524C14.1772 3.6929 13.5708 4.09924 13.06 4.61L12 5.67L10.94 4.61C9.9083 3.57831 8.50903 2.99479 7.05 2.99479C5.59096 2.99479 4.19169 3.57831 3.16 4.61C2.1283 5.6417 1.54478 7.04097 1.54478 8.5C1.54478 9.95903 2.1283 11.3583 3.16 12.39L4.22 13.45L12 21.23L19.78 13.45L20.84 12.39C21.3508 11.8792 21.7571 11.2728 22.0348 10.6054C22.3124 9.93789 22.4559 9.22249 22.4559 8.5C22.4559 7.77751 22.3124 7.06211 22.0348 6.39464C21.7571 5.72718 21.3508 5.12075 20.84 4.61Z" stroke={filled ? '#F20C8F' : '#6B7280'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 12C1 12 5 4 12 4C19 4 23 12 23 12C23 12 19 20 12 20C5 20 1 12 1 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="2"/>
    <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
    <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="2"/>
    <path d="M8.59 13.51L15.42 17.49M15.41 6.51L8.59 10.49" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="8" stroke="#9CA3AF" strokeWidth="2"/>
    <path d="M21 21L16.65 16.65" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const GridIcon = ({ active }: { active: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="7" height="7" rx="1" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2"/>
    <rect x="14" y="3" width="7" height="7" rx="1" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2"/>
    <rect x="3" y="14" width="7" height="7" rx="1" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2"/>
    <rect x="14" y="14" width="7" height="7" rx="1" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2"/>
  </svg>
);

const ListIcon = ({ active }: { active: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <line x1="3" y1="6" x2="21" y2="6" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2" strokeLinecap="round"/>
    <line x1="3" y1="12" x2="21" y2="12" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2" strokeLinecap="round"/>
    <line x1="3" y1="18" x2="21" y2="18" stroke={active ? '#083A85' : '#9CA3AF'} strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/>
    <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

// Social Media Icons with Brand Colors
const WhatsAppIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="#25D366" xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const FacebookIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="#1877F2" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const TwitterIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="#000000" xmlns="http://www.w3.org/2000/svg">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const EmailIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#EA4335" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
    <polyline points="22,6 12,13 2,6"/>
  </svg>
);

const LinkIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
  </svg>
);

const QRCodeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="7" height="7"/>
    <rect x="14" y="3" width="7" height="7"/>
    <rect x="3" y="14" width="7" height="7"/>
    <rect x="14" y="14" width="3" height="3"/>
    <rect x="18" y="14" width="3" height="3"/>
    <rect x="14" y="18" width="3" height="3"/>
    <rect x="18" y="18" width="3" height="3"/>
  </svg>
);

// Navigation Icons for Image Viewer
const ChevronLeftIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ImageIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
    <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/>
    <path d="M21 15L16 10L5 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ZoomInIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
    <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M11 8V14M8 11H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const FullscreenIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M8 3H5C3.89543 3 3 3.89543 3 5V8M21 8V5C21 3.89543 20.1046 3 19 3H16M16 21H19C20.1046 21 21 20.1046 21 19V16M3 16V19C3 20.1046 3.89543 21 5 21H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22 2L11 13M22 2L15 22L11 13M22 2L2 9L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CheckCircleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7674 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.7649 14.1003 1.98232 16.07 2.85999" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M22 4L12 14.01L9 11.01" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// Clients fetched from GET /api/remote/photographer/clients (PhotographerClientDTO),
// flattened to the lookup fields the upload + share-to-client flows actually use.
interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImage: string;
}

// Album shape used across the photographer gallery page. Sourced from
// GET /api/remote/photographer/albums (GalleryResponseDTO summary), with
// `images` flattened to plain string URLs since the rest of this page
// treats album images as a list of URLs, not media-item objects.
interface Album {
  id: string;
  title: string;
  category: string;
  date: string;
  client: string;
  clientId: string;
  clientAvatar: string;
  views: number;
  likes: number;
  downloads: number;
  thumbnail: string;
  featured: boolean;
  sharedWithClient: boolean;
  photoCount: number;
  liked: boolean;
  images: string[];
  /** False for a standalone paid album: the server refuses to send it to a client; it is published instead. */
  canSend?: boolean;
}


interface GalleryProps {
  userType?: 'photographer' | 'client';
}

const Gallery = ({ userType = 'photographer' }: GalleryProps) => {
  const { colors, actualTheme } = useTheme();
  const [photos, setPhotos] = useState<Album[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoadingAlbums, setIsLoadingAlbums] = useState(true);
  const [albumsError, setAlbumsError] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Album | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharePhoto, setSharePhoto] = useState<Album | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Image Viewer State
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [viewerAlbum, setViewerAlbum] = useState<Album | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Multi-Select Gallery View State
  const [showMultiSelectView, setShowMultiSelectView] = useState(false);
  const [multiSelectAlbum, setMultiSelectAlbum] = useState<Album | null>(null);
  const [selectedImages, setSelectedImages] = useState<number[]>([]);
  const [isSelectMode, setIsSelectMode] = useState(false);

  // Share to Client State
  const [showClientSelector, setShowClientSelector] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [shareToClientSuccess, setShareToClientSuccess] = useState(false);
  const [shareType, setShareType] = useState<'album' | 'images'>('album'); // 'album' for full album, 'images' for selected images
  const [maxImagesLimit, setMaxImagesLimit] = useState<string>(''); // Maximum images client can select for photobook

  // Upload form state
  // File[] (not FileList) so clicking the upload tile a second time
  // appends to the prior selection instead of replacing it. The native
  // input.files property is a snapshot of the most recent picker
  // session, so storing it directly threw away every earlier batch.
  const [selectedFiles, setSelectedFiles] = useState<File[] | null>(null);
  const [uploadedImagePreviews, setUploadedImagePreviews] = useState<string[]>([]);
  const [selectedCoverIndex, setSelectedCoverIndex] = useState<number>(0);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('');
  const [uploadClientId, setUploadClientId] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadFeatured, setUploadFeatured] = useState(false);
  const [uploadShared, setUploadShared] = useState(true);

  // Delete confirmation modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [albumToDelete, setAlbumToDelete] = useState<Album | null>(null);

  // Notification modal state
  const [notificationModal, setNotificationModal] = useState<{ show: boolean; title: string; message: string; type: 'success' | 'info' | 'warning' | 'error' }>({ show: false, title: '', message: '', type: 'info' });

  // Confirmation modal state
  const [confirmationModal, setConfirmationModal] = useState<{ show: boolean; title: string; message: string; onConfirm: () => void }>({ show: false, title: '', message: '', onConfirm: () => {} });

  // Pull this photographer's albums + clients from the backend on mount.
  // Both endpoints already exist server-side; the page used to ship a
  // hardcoded sample set instead of calling them.
  const fetchAlbums = useCallback(async () => {
    setIsLoadingAlbums(true);
    setAlbumsError(null);
    try {
      const apiUrl = getApiUrl();
      const response = await dashboardAuthFetch(`${apiUrl}/api/remote/photographer/albums`);
      if (!response.ok) throw new Error(`Failed to fetch albums: ${response.status}`);
      const json = await response.json();
      const list: Record<string, unknown>[] = json?.action === 1 && Array.isArray(json?.data) ? json.data : [];

      const formatDate = (raw: unknown): string => {
        if (typeof raw !== 'string' || !raw) return '';
        const d = new Date(raw);
        if (isNaN(d.getTime())) return raw;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      };

      const mapped: Album[] = list.map((a) => {
        const rawImages = Array.isArray(a.images) ? (a.images as Record<string, unknown>[]) : [];
        const imageUrls = rawImages
          .map((img) => normalizeImageUrl((img?.fileUrl as string) || '') || '')
          .filter(Boolean);
        const cover = normalizeImageUrl((a.coverImage as string) || '') || imageUrls[0] || '';
        const eventDate = (a.eventDate as string) || (a.albumDate as string) || (a.createdAt as string) || '';
        return {
          id: String(a.id ?? ''),
          title: (a.title as string) || (a.eventTitle as string) || 'Untitled Album',
          category: (a.category as string) || 'General',
          date: formatDate(eventDate),
          client: (a.clientName as string) || '',
          clientId: a.clientId ? String(a.clientId) : '',
          clientAvatar: '',
          views: 0,
          likes: 0,
          downloads: 0,
          thumbnail: cover,
          featured: false,
          sharedWithClient: a.sent === true,
          canSend: !((a.albumType === 'standalone' || a.standalone === true || a.isStandalone === true) && a.freeAlbum !== true),
          photoCount: typeof a.imageCount === 'number' ? a.imageCount : 0,
          liked: false,
          images: imageUrls,
        };
      });

      setPhotos(mapped);
    } catch (err) {
      setAlbumsError(err instanceof Error ? err.message : 'Failed to load albums');
      setPhotos([]);
    } finally {
      setIsLoadingAlbums(false);
    }
  }, []);

  const fetchClients = useCallback(async () => {
    try {
      const apiUrl = getApiUrl();
      const response = await dashboardAuthFetch(`${apiUrl}/api/remote/photographer/clients`);
      if (!response.ok) return;
      const json = await response.json();
      const list: Record<string, unknown>[] = json?.action === 1 && Array.isArray(json?.data) ? json.data : [];
      const mapped: Client[] = list.map((c) => ({
        id: String(c.id ?? ''),
        firstName: (c.firstName as string) || '',
        lastName: (c.lastName as string) || '',
        email: (c.email as string) || '',
        profileImage: normalizeImageUrl((c.profilePicture as string) || '') || '',
      }));
      setClients(mapped);
    } catch {
      setClients([]);
    }
  }, []);

  useEffect(() => {
    fetchAlbums();
    fetchClients();
  }, [fetchAlbums, fetchClients]);

  // Auto-save state for add album modal
  const [isRestoringDraft, setIsRestoringDraft] = useState(false);
  const [showDraftRestoredNotice, setShowDraftRestoredNotice] = useState(false);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-save album form data to IndexedDB
  const saveAlbumDraft = useCallback(async () => {
    const formData: AddAlbumFormData = {
      uploadTitle,
      uploadCategory,
      uploadClientId,
      uploadDescription,
      uploadFeatured,
      uploadShared,
      selectedCoverIndex,
      uploadedImagePreviews,
      userType,
      savedAt: Date.now()
    };

    // Only save if there's actual data entered
    const hasData = uploadTitle || uploadCategory || uploadClientId ||
                    uploadDescription || uploadedImagePreviews.length > 0;

    if (hasData) {
      try {
        await galleryFormStorage.setItem(`${ADD_ALBUM_FORM_KEY}_${userType}`, formData);
      } catch (error) {
        console.error('Failed to save album draft:', error);
      }
    }
  }, [uploadTitle, uploadCategory, uploadClientId, uploadDescription, uploadFeatured, uploadShared, selectedCoverIndex, uploadedImagePreviews, userType]);

  // Debounced auto-save when form fields change
  useEffect(() => {
    if (showUploadModal && !isRestoringDraft) {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      autoSaveTimeoutRef.current = setTimeout(() => {
        saveAlbumDraft();
      }, 500); // Save after 500ms of inactivity
    }

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [showUploadModal, isRestoringDraft, saveAlbumDraft]);

  // Restore saved draft when modal opens
  useEffect(() => {
    const restoreDraft = async () => {
      if (showUploadModal) {
        try {
          const savedDraft = await galleryFormStorage.getItem<AddAlbumFormData>(`${ADD_ALBUM_FORM_KEY}_${userType}`);
          if (savedDraft && savedDraft.userType === userType) {
            setIsRestoringDraft(true);
            setUploadTitle(savedDraft.uploadTitle || '');
            setUploadCategory(savedDraft.uploadCategory || '');
            setUploadClientId(savedDraft.uploadClientId || '');
            setUploadDescription(savedDraft.uploadDescription || '');
            setUploadFeatured(savedDraft.uploadFeatured || false);
            setUploadShared(savedDraft.uploadShared !== undefined ? savedDraft.uploadShared : true);
            setSelectedCoverIndex(savedDraft.selectedCoverIndex || 0);
            setUploadedImagePreviews(savedDraft.uploadedImagePreviews || []);

            // Show notice that draft was restored
            setShowDraftRestoredNotice(true);
            setTimeout(() => setShowDraftRestoredNotice(false), 3000);

            // Allow auto-save after restoration is complete
            setTimeout(() => setIsRestoringDraft(false), 100);
          }
        } catch (error) {
          console.error('Failed to restore album draft:', error);
        }
      }
    };

    restoreDraft();
  }, [showUploadModal, userType]);

  // Clear saved album draft from IndexedDB
  const clearAlbumDraft = useCallback(async () => {
    try {
      await galleryFormStorage.removeItem(`${ADD_ALBUM_FORM_KEY}_${userType}`);
    } catch (error) {
      console.error('Failed to clear album draft:', error);
    }
  }, [userType]);

  // Reset upload form
  const resetUploadForm = (clearDraft: boolean = true) => {
    setSelectedFiles(null);
    setUploadedImagePreviews([]);
    setSelectedCoverIndex(0);
    setUploadTitle('');
    setUploadCategory('');
    setUploadClientId('');
    setUploadDescription('');
    setUploadFeatured(false);
    setUploadShared(true);
    if (clearDraft) {
      clearAlbumDraft();
    }
  };

  const toggleShareStatus = (photoId: string) => {
    setPhotos(photos.map(photo =>
      photo.id === photoId ? { ...photo, sharedWithClient: !photo.sharedWithClient } : photo
    ));
  };

  const openDeleteModal = (photo: Album) => {
    setAlbumToDelete(photo);
    setShowDeleteModal(true);
  };

  const confirmDeleteAlbum = () => {
    if (albumToDelete) {
      setPhotos(photos.filter(photo => photo.id !== albumToDelete.id));
      setShowDeleteModal(false);
      setAlbumToDelete(null);
    }
  };

  const cancelDeleteAlbum = () => {
    setShowDeleteModal(false);
    setAlbumToDelete(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const added = Array.from(e.target.files);
    const newPreviews = added.map(file => URL.createObjectURL(file));
    setSelectedFiles(prev => (prev ? [...prev, ...added] : added));
    setUploadedImagePreviews(prev => {
      const merged = [...prev, ...newPreviews];
      // Default cover to the very first image when this is the first
      // selection; otherwise leave the existing cover pick intact.
      if (prev.length === 0) setSelectedCoverIndex(0);
      return merged;
    });
    // Clear the input so picking the same file twice still fires
    // onChange — browsers suppress change events when the value is
    // unchanged.
    e.target.value = '';
  };

  const handleCopyLink = (link: string) => {
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const getShareLink = (photo: Album) => {
    return `https://connekt.app/gallery/${photo.id}/${photo.title.toLowerCase().replace(/\s+/g, '-')}`;
  };

  const handleUpload = () => {
    if (!selectedFiles || selectedFiles.length === 0) {
      setNotificationModal({ show: true, title: 'Required', message: 'Please select at least one file to upload.', type: 'warning' });
      return;
    }
    if (!uploadTitle.trim()) {
      setNotificationModal({ show: true, title: 'Required', message: 'Please enter a title for the album.', type: 'warning' });
      return;
    }
    if (!uploadCategory) {
      setNotificationModal({ show: true, title: 'Required', message: 'Please select a category.', type: 'warning' });
      return;
    }
    if (!uploadClientId) {
      setNotificationModal({ show: true, title: 'Required', message: 'Please select a client.', type: 'warning' });
      return;
    }

    // Get selected client details
    const selectedClient = clients.find(c => c.id === uploadClientId);

    // Create ONE album with all selected images.
    // NOTE: this currently only updates local state. the file does not yet
    // POST to /api/remote/photographer/albums. Wiring the actual upload is
    // tracked separately. The optimistic id is a client-side UUID so it
    // stays unique even after a backend refetch overwrites this entry.
    const newAlbum: Album = {
      id: typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `tmp-${Date.now()}`,
      title: uploadTitle,
      category: uploadCategory.charAt(0).toUpperCase() + uploadCategory.slice(1),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      client: selectedClient ? `${selectedClient.firstName} ${selectedClient.lastName}` : '',
      clientId: uploadClientId,
      clientAvatar: selectedClient?.profileImage || '',
      views: 0,
      likes: 0,
      downloads: 0,
      thumbnail: uploadedImagePreviews[selectedCoverIndex], // Use selected cover photo
      featured: uploadFeatured,
      sharedWithClient: uploadShared,
      photoCount: selectedFiles.length,
      liked: false,
      images: uploadedImagePreviews // All images in this single album
    };

    // Add the new album to the gallery
    setPhotos([newAlbum, ...photos]);

    // Reset form and close modal
    resetUploadForm();
    setShowUploadModal(false);

    setNotificationModal({ show: true, title: 'Upload Successful', message: `Successfully uploaded ${selectedFiles.length} photo(s) to the album!`, type: 'success' });
  };

  const categories = ['All', 'Wedding', 'Portrait', 'Event', 'Product', 'Fashion', 'Architecture'];

  // Image Viewer Functions
  const openImageViewer = (album: Album, startIndex: number = 0) => {
    setViewerAlbum(album);
    setCurrentImageIndex(startIndex);
    setShowImageViewer(true);
  };

  const closeImageViewer = () => {
    setShowImageViewer(false);
    // Return to multi-select view if it was open before
    if (multiSelectAlbum) {
      setShowMultiSelectView(true);
    }
    setViewerAlbum(null);
    setCurrentImageIndex(0);
  };

  const goToPrevImage = () => {
    if (viewerAlbum) {
      setCurrentImageIndex((prev) =>
        prev === 0 ? viewerAlbum.images.length - 1 : prev - 1
      );
    }
  };

  const goToNextImage = () => {
    if (viewerAlbum) {
      setCurrentImageIndex((prev) =>
        prev === viewerAlbum.images.length - 1 ? 0 : prev + 1
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') goToPrevImage();
    if (e.key === 'ArrowRight') goToNextImage();
    if (e.key === 'Escape') closeImageViewer();
  };

  // Multi-Select Gallery Functions
  const openMultiSelectView = (album: Album) => {
    setMultiSelectAlbum(album);
    setSelectedImages([]);
    setIsSelectMode(false);
    setShowMultiSelectView(true);
  };

  const closeMultiSelectView = () => {
    setShowMultiSelectView(false);
    setMultiSelectAlbum(null);
    setSelectedImages([]);
    setIsSelectMode(false);
  };

  const toggleImageSelection = (index: number) => {
    setSelectedImages(prev =>
      prev.includes(index)
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const selectAllImages = () => {
    if (multiSelectAlbum) {
      setSelectedImages(multiSelectAlbum.images.map((_, index) => index));
    }
  };

  const deselectAllImages = () => {
    setSelectedImages([]);
  };

  // Download a single image
  const downloadImage = async (imageUrl: string, filename: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      // Fallback: open image in new tab if fetch fails (e.g., CORS issues)
      window.open(imageUrl, '_blank');
    }
  };

  const handleBulkDownload = async () => {
    if (multiSelectAlbum && selectedImages.length > 0) {
      const albumName = multiSelectAlbum.title.replace(/[^a-z0-9]/gi, '_');
      for (let i = 0; i < selectedImages.length; i++) {
        const index = selectedImages[i];
        const filename = `${albumName}_${index + 1}.jpg`;
        await downloadImage(multiSelectAlbum.images[index], filename);
        // Small delay between downloads to prevent browser blocking
        if (i < selectedImages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }
    }
  };

  // Download current image in viewer
  const handleDownloadCurrentImage = () => {
    if (viewerAlbum) {
      const albumName = viewerAlbum.title.replace(/[^a-z0-9]/gi, '_');
      const filename = `${albumName}_${currentImageIndex + 1}.jpg`;
      downloadImage(viewerAlbum.images[currentImageIndex], filename);
    }
  };

  const handleBulkShare = () => {
    if (multiSelectAlbum && selectedImages.length > 0) {
      const shareText = `Check out these ${selectedImages.length} photos from "${multiSelectAlbum.title}"`;
      if (navigator.share) {
        navigator.share({
          title: multiSelectAlbum.title,
          text: shareText,
          url: window.location.href
        });
      } else {
        navigator.clipboard.writeText(shareText);
        setNotificationModal({ show: true, title: 'Copied', message: 'Share link copied to clipboard!', type: 'success' });
      }
    }
  };

  const handleBulkDelete = () => {
    if (selectedImages.length > 0) {
      const count = selectedImages.length;
      setConfirmationModal({
        show: true,
        title: 'Delete Images',
        message: `Are you sure you want to delete ${count} image(s)? This action cannot be undone.`,
        onConfirm: () => {
          setNotificationModal({ show: true, title: 'Images Deleted', message: `${count} image(s) deleted successfully!`, type: 'success' });
          setSelectedImages([]);
          setConfirmationModal({ show: false, title: '', message: '', onConfirm: () => {} });
        }
      });
    }
  };

  // Share to Client Functions
  const openClientSelector = (type: 'album' | 'images') => {
    setShareType(type);
    // Auto-select the dedicated client since each album has only one assigned client
    const dedicatedClientId = type === 'album' ? sharePhoto?.clientId : multiSelectAlbum?.clientId;
    setSelectedClientId(dedicatedClientId || null);
    setShareToClientSuccess(false);
    setShowClientSelector(true);
  };

  const closeClientSelector = () => {
    setShowClientSelector(false);
    setSelectedClientId(null);
    setShareToClientSuccess(false);
  };

  const handleShareToClient = () => {
    if (!selectedClientId) return;

    const client = clients.find(c => c.id === selectedClientId);
    if (!client) return;

    // Simulate sharing
    setShareToClientSuccess(true);

    // Auto close after 2 seconds
    setTimeout(() => {
      closeClientSelector();
      if (shareType === 'album' && sharePhoto) {
        // Update the album's sharedWithClient status
        setPhotos(photos.map(p =>
          p.id === sharePhoto.id ? { ...p, sharedWithClient: true } : p
        ));
      }
    }, 2000);
  };

  const handleBulkShareToClient = () => {
    if (selectedImages.length > 0) {
      openClientSelector('images');
    }
  };

  const filteredPhotos = photos.filter(photo => {
    const matchesCategory = filterCategory === 'All' || photo.category === filterCategory;
    const matchesSearch = photo.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         photo.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         photo.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const stats = {
    total: photos.length,
    totalPhotos: photos.reduce((sum, photo) => sum + photo.photoCount, 0),
    featured: photos.filter(photo => photo.featured).length,
    shared: photos.filter(photo => photo.sharedWithClient).length,
    private: photos.filter(photo => !photo.sharedWithClient).length
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: colors.bgPrimary }}>
      <style>{`
        @media (max-width: 768px) {
          .mobile-header {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 1rem;
          }
          .mobile-header button {
            width: 100%;
            justify-content: center;
          }
          .mobile-stats-grid {
            grid-template-columns: repeat(4, 1fr) !important;
            gap: 0.5rem !important;
          }
          .mobile-stats-grid > div {
            padding: 0.75rem !important;
          }
          .mobile-stats-grid > div > div:first-child {
            font-size: 0.7rem !important;
            margin-bottom: 0.15rem !important;
          }
          .mobile-stats-grid > div > div:last-child {
            font-size: 1.1rem !important;
          }
          .mobile-filters {
            flex-direction: column !important;
            align-items: stretch !important;
          }
          .mobile-search-section {
            width: 100% !important;
          }
          .mobile-search-section > div {
            flex-direction: column !important;
            width: 100% !important;
          }
          .mobile-search-section input {
            width: 100% !important;
          }
          .mobile-view-toggle {
            display: none !important;
          }
          .mobile-gallery-grid {
            grid-template-columns: 1fr !important;
            gap: 1rem !important;
            margin-bottom: 2rem !important;
          }
          .mobile-gallery-grid > div {
            margin-bottom: 1rem !important;
          }
          .mobile-album-card-content {
            padding-bottom: 1rem !important;
          }
          .mobile-list-view {
            overflow-x: auto !important;
            -webkit-overflow-scrolling: touch;
            margin-bottom: 2rem !important;
          }
          .mobile-list-view table {
            min-width: 900px;
          }
          .mobile-main-content {
            padding: 0.75rem !important;
            padding-bottom: 8rem !important;
            overflow-y: auto !important;
          }
          .mobile-title {
            font-size: 1.5rem !important;
          }
          .mobile-subtitle {
            font-size: 0.85rem !important;
          }
          .mobile-modal {
            width: 95% !important;
            max-width: 500px !important;
            max-height: 85vh !important;
            padding: 1rem !important;
            padding-bottom: 5rem !important;
          }
          .mobile-browse-modal-content {
            padding-bottom: 8rem !important;
          }
          .mobile-browse-grid {
            grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)) !important;
            gap: 0.75rem !important;
            padding-bottom: 5rem !important;
          }
        }
        @media (max-width: 640px) {
          .mobile-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 0.4rem !important;
          }
          .mobile-stats-grid > div {
            padding: 0.6rem !important;
          }
          .mobile-stats-grid > div > div:first-child {
            font-size: 0.65rem !important;
          }
          .mobile-stats-grid > div > div:last-child {
            font-size: 1rem !important;
          }
          .mobile-title {
            font-size: 1.3rem !important;
          }
          .mobile-subtitle {
            font-size: 0.8rem !important;
          }
          .mobile-filters button {
            font-size: 0.8rem !important;
            padding: 0.4rem 0.8rem !important;
          }
          .mobile-gallery-grid {
            margin-bottom: 3rem !important;
          }
          .mobile-gallery-grid > div {
            margin-bottom: 1.5rem !important;
          }
          .mobile-album-card-content {
            padding-bottom: 1.5rem !important;
          }
          .mobile-list-view {
            margin-bottom: 3rem !important;
          }
          .mobile-list-view table {
            min-width: 700px;
          }
          .mobile-main-content {
            padding: 0.5rem !important;
            padding-bottom: 10rem !important;
          }
          .mobile-modal {
            width: 95% !important;
            max-width: 95% !important;
            padding: 1rem !important;
            padding-bottom: 6rem !important;
          }
          .mobile-browse-modal-content {
            padding-bottom: 12rem !important;
          }
          .mobile-browse-grid {
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)) !important;
            gap: 0.5rem !important;
            padding-bottom: 8rem !important;
          }
        }
      `}</style>
      <Sidebar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Topbar userRole={userType} />

        {/* Main Content */}
        <div className="mobile-main-content" style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.5rem'
        }}>
          {/* Header */}
          <div className="mobile-header" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem'
          }}>
            <div>
              <h1 className="mobile-title" style={{
                fontSize: '1.8rem',
                fontWeight: '700',
                color: colors.textPrimary,
                margin: 0
              }}>My Gallery</h1>
              <p className="mobile-subtitle" style={{
                fontSize: '0.95rem',
                color: colors.textSecondary,
                marginTop: '0.25rem'
              }}>Manage and share your photo collections with clients</p>
            </div>
            <button
              onClick={() => setShowUploadModal(true)}
              style={{
                padding: '0.75rem 1.5rem',
                backgroundColor: '#083A85',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '0.9rem',
                fontWeight: '600',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#062D6B';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#083A85';
              }}
            >
              <i className="bi bi-plus-lg" style={{ fontSize: '1rem' }}></i>
              New Album
            </button>
          </div>

          {/* Stats Cards */}
          <div className="mobile-stats-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '1rem',
            marginBottom: '1.5rem'
          }}>
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '1.25rem',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <div style={{ fontSize: '0.85rem', color: colors.textSecondary, marginBottom: '0.25rem' }}>Albums</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: actualTheme === 'dark' ? '#60A5FA' : '#083A85' }}>{stats.total}</div>
            </div>
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '1.25rem',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <div style={{ fontSize: '0.85rem', color: colors.textSecondary, marginBottom: '0.25rem' }}>Total Photos</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: actualTheme === 'dark' ? '#60A5FA' : '#083A85' }}>{formatNumber(stats.totalPhotos)}</div>
            </div>
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '1.25rem',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <div style={{ fontSize: '0.85rem', color: colors.textSecondary, marginBottom: '0.25rem' }}>Shared</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--g-success, #10B981)' }}>{stats.shared}</div>
            </div>
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '1.25rem',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <div style={{ fontSize: '0.85rem', color: colors.textSecondary, marginBottom: '0.25rem' }}>Private</div>
              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--g-warning, #F59E0B)' }}>{stats.private}</div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="mobile-filters" style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.5rem',
            flexWrap: 'wrap'
          }}>
            {/* Category Filters */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setFilterCategory(category)}
                  style={{
                    padding: '0.5rem 1rem',
                    border: filterCategory === category ? 'none' : `1px solid ${colors.borderPrimary}`,
                    backgroundColor: filterCategory === category ? '#083A85' : colors.bgCard,
                    color: filterCategory === category ? 'white' : colors.textSecondary,
                    borderRadius: '0.5rem',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="mobile-search-section" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {/* Search */}
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }}>
                  <SearchIcon />
                </div>
                <input
                  type="text"
                  placeholder="Search albums..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    padding: '0.625rem 1rem 0.625rem 2.75rem',
                    border: '2px solid #D1D5DB',
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    outline: 'none',
                    transition: 'all 0.2s',
                    color: colors.textPrimary,
                    backgroundColor: colors.bgCard,
                    width: '280px'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#083A85';
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 58, 133, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#D1D5DB';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
              </div>

              {/* View Mode Toggle */}
              <div className="mobile-view-toggle" style={{
                display: 'flex',
                gap: '0.25rem',
                backgroundColor: colors.bgTertiary,
                padding: '0.25rem',
                borderRadius: '0.5rem'
              }}>
                <button
                  onClick={() => setViewMode('grid')}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    backgroundColor: viewMode === 'grid' ? colors.bgCard : 'transparent',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: viewMode === 'grid' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <GridIcon active={viewMode === 'grid'} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    backgroundColor: viewMode === 'list' ? colors.bgCard : 'transparent',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: viewMode === 'list' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <ListIcon active={viewMode === 'list'} />
                </button>
              </div>
            </div>
          </div>

          {/* Results Count */}
          <div style={{ marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.9rem', color: colors.textSecondary }}>
              Showing {filteredPhotos.length} album{filteredPhotos.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Gallery Grid - 3 columns */}
          {viewMode === 'grid' ? (
            <div className="mobile-gallery-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1.25rem'
            }}>
              {filteredPhotos.map((photo) => (
                <div
                  key={photo.id}
                  style={{
                    backgroundColor: colors.bgCard,
                    borderRadius: '1rem',
                    overflow: 'hidden',
                    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                    border: '1px solid rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    setSelectedPhoto(photo);
                    setShowViewModal(true);
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px)';
                    e.currentTarget.style.boxShadow = '0 35px 60px -15px rgba(0, 0, 0, 0.2), 0 15px 30px -10px rgba(0, 0, 0, 0.15)';
                    e.currentTarget.style.borderColor = '#083A85';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(0, 0, 0, 0.1)';
                  }}
                >
                  {/* Image Container */}
                  <div style={{
                    position: 'relative',
                    height: '200px',
                    overflow: 'hidden'
                  }}>
                    <Image
                      src={photo.thumbnail}
                      alt={photo.title}
                      fill
                      style={{ objectFit: 'cover', transition: 'transform 0.3s' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    />
                    {/* Gradient Overlay */}
                    <div style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: '60%',
                      background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)',
                      pointerEvents: 'none'
                    }} />

                    {/* Top Left - Category Badge */}
                    <div style={{
                      position: 'absolute',
                      top: '0.75rem',
                      left: '0.75rem',
                      backgroundColor: 'rgba(8, 58, 133, 0.9)',
                      color: 'white',
                      padding: '0.25rem 0.625rem',
                      borderRadius: '0.375rem',
                      fontSize: '0.75rem',
                      fontWeight: '600'
                    }}>
                      {photo.category}
                    </div>

                    {/* Top Right - Featured Badge */}
                    {photo.featured && (
                      <div style={{
                        position: 'absolute',
                        top: '0.75rem',
                        right: '0.75rem'
                      }}>
                        <div style={{
                          backgroundColor: '#FCD34D',
                          color: 'var(--g-warning, #92400E)',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '0.375rem',
                          fontSize: '0.7rem',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          <i className="bi bi-star-fill" style={{ fontSize: '0.65rem' }}></i>
                          Featured
                        </div>
                      </div>
                    )}

                    {/* Bottom - Photo count */}
                    <div style={{
                      position: 'absolute',
                      bottom: '0.75rem',
                      right: '0.75rem'
                    }}>
                      <div style={{
                        backgroundColor: actualTheme === 'dark' ? 'rgba(31, 41, 55, 0.95)' : 'rgba(255,255,255,0.9)',
                        color: colors.textPrimary,
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0.375rem',
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}>
                        {photo.photoCount} photos
                      </div>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="mobile-album-card-content" style={{ padding: '1rem' }}>
                    {/* Title & Client */}
                    <div style={{ marginBottom: '0.75rem' }}>
                      <h3 style={{
                        fontSize: '1.1rem',
                        fontWeight: '600',
                        color: colors.textPrimary,
                        margin: 0,
                        marginBottom: '0.5rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>{photo.title}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '24px', height: '24px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                          <Image
                            src={photo.clientAvatar}
                            alt={photo.client}
                            width={24}
                            height={24}
                            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                          />
                        </div>
                        <span style={{ fontSize: '0.9rem', color: colors.textSecondary }}>{photo.client}</span>
                      </div>
                    </div>

                    {/* Date & Status */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid #F3F4F6'
                    }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--g-text-muted, #9CA3AF)' }}>{photo.date}</span>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        backgroundColor: photo.sharedWithClient
                          ? (actualTheme === 'dark' ? '#064E3B' : '#D1FAE5')
                          : (actualTheme === 'dark' ? '#78350F' : '#FEF3C7'),
                        padding: '0.25rem 0.625rem',
                        borderRadius: '9999px',
                        fontSize: '0.8rem',
                        fontWeight: '500',
                        color: photo.sharedWithClient
                          ? (actualTheme === 'dark' ? '#6EE7B7' : '#065F46')
                          : (actualTheme === 'dark' ? '#FCD34D' : '#92400E')
                      }}>
                        <i className={`bi ${photo.sharedWithClient ? 'bi-check-circle-fill' : 'bi-lock-fill'}`} style={{ fontSize: '0.7rem' }}></i>
                        {photo.sharedWithClient ? 'Shared' : 'Private'}
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div style={{
                      display: 'flex',
                      gap: '0.5rem',
                      marginTop: '0.75rem'
                    }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openMultiSelectView(photo);
                        }}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          border: '2px solid #062a63',
                          backgroundColor: '#083A85',
                          color: 'white',
                          fontSize: '0.8rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.25rem',
                          transition: 'all 0.2s'
                        }}
                      >
                        <EyeIcon />
                        Browse
                      </button>
                      {photo.canSend !== false ? (
<button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSharePhoto(photo);
                          setShowShareModal(true);
                        }}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          border: '2px solid #16A34A',
                          backgroundColor: '#F0FDF4',
                          color: 'var(--g-success, #16A34A)',
                          fontSize: '0.8rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.25rem',
                          transition: 'all 0.2s'
                        }}
                      >
                        <SendIcon />
                        Send
                      </button>
) : null}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPhoto(photo);
                          setShowEditModal(true);
                        }}
                        style={{
                          width: '36px',
                          height: '36px',
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          border: `2px solid ${colors.borderSecondary}`,
                          backgroundColor: colors.bgTertiary,
                          color: colors.textPrimary,
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s'
                        }}
                        title="Edit Album"
                      >
                        <i className="bi bi-pencil" style={{ fontSize: '0.9rem' }}></i>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openDeleteModal(photo);
                        }}
                        style={{
                          width: '36px',
                          height: '36px',
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          border: '2px solid #FCA5A5',
                          backgroundColor: '#FEE2E2',
                          color: 'var(--g-error, #DC2626)',
                          fontSize: '0.85rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s'
                        }}
                        title="Delete Album"
                      >
                        <i className="bi bi-trash" style={{ fontSize: '0.9rem' }}></i>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* List View */
            <div className="mobile-list-view" style={{
              backgroundColor: colors.bgCard,
              borderRadius: 14,
              overflow: 'hidden',
              boxShadow: '0 4px 16px -6px rgba(8, 58, 133, 0.10)',
              border: `1px solid ${colors.borderPrimary}`,
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{
                    borderBottom: `1px solid ${colors.borderPrimary}`,
                    background: actualTheme === 'dark'
                      ? 'linear-gradient(135deg, rgba(8,58,133,0.16) 0%, rgba(242,12,143,0.08) 100%)'
                      : 'linear-gradient(135deg, rgba(8,58,133,0.04) 0%, rgba(242,12,143,0.03) 100%)',
                  }}>
                    <th style={{ textAlign: 'left', padding: '0.7rem 1.1rem', fontSize: '0.62rem', fontWeight: 700, color: '#F20C8F', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Album</th>
                    <th style={{ textAlign: 'left', padding: '0.7rem 1.1rem', fontSize: '0.62rem', fontWeight: 700, color: '#F20C8F', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Client</th>
                    <th style={{ textAlign: 'center', padding: '0.7rem 1.1rem', fontSize: '0.62rem', fontWeight: 700, color: '#F20C8F', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Photos</th>
                    <th style={{ textAlign: 'center', padding: '0.7rem 1.1rem', fontSize: '0.62rem', fontWeight: 700, color: '#F20C8F', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Status</th>
                    <th style={{ textAlign: 'center', padding: '0.7rem 1.1rem', fontSize: '0.62rem', fontWeight: 700, color: '#F20C8F', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPhotos.map((photo, idx) => (
                    <tr
                      key={photo.id}
                      style={{
                        borderBottom: idx < filteredPhotos.length - 1 ? `1px solid ${colors.borderPrimary}` : 'none',
                        cursor: 'pointer',
                        transition: 'background-color 0.18s',
                      }}
                      onClick={() => {
                        setSelectedPhoto(photo);
                        setShowViewModal(true);
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = actualTheme === 'dark' ? 'rgba(8,58,133,0.10)' : 'rgba(8,58,133,0.04)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <td style={{ padding: '0.9rem 1.1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{
                            position: 'relative',
                            width: 84, height: 60,
                            borderRadius: 9,
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: `1px solid ${colors.borderPrimary}`,
                            boxShadow: '0 3px 8px rgba(8,58,133,0.12)',
                          }}>
                            <Image src={photo.thumbnail} alt={photo.title} fill style={{ objectFit: 'cover' }} />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <h3 style={{
                                fontSize: '0.95rem', fontWeight: 800, color: colors.textPrimary,
                                margin: 0, letterSpacing: '-0.005em',
                              }}>{photo.title}</h3>
                              {photo.featured && (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                                  color: 'white',
                                  padding: '0.18rem 0.5rem',
                                  borderRadius: 9999,
                                  fontSize: '0.6rem',
                                  fontWeight: 800,
                                  letterSpacing: '0.06em',
                                  textTransform: 'uppercase',
                                  boxShadow: '0 3px 8px rgba(245,158,11,0.30)',
                                }}>
                                  <i className="bi bi-star-fill" style={{ fontSize: 9 }} />
                                  Featured
                                </span>
                              )}
                            </div>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: 4,
                              padding: '0.18rem 0.55rem',
                              background: 'linear-gradient(135deg, rgba(8,58,133,0.10) 0%, rgba(242,12,143,0.08) 100%)',
                              border: '1px solid rgba(8,58,133,0.18)',
                              color: actualTheme === 'dark' ? '#BFDBFE' : '#083A85',
                              borderRadius: 9999,
                              fontSize: '0.66rem',
                              fontWeight: 700,
                              letterSpacing: '-0.005em',
                              marginTop: 4,
                            }}>
                              <i className="bi bi-tag-fill" style={{ fontSize: 9, color: '#F20C8F' }} />
                              {photo.category}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1.1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: '50%',
                            padding: 1.5,
                            background: 'linear-gradient(135deg, #083A85 0%, #F20C8F 100%)',
                            boxShadow: '0 3px 6px rgba(8,58,133,0.18)',
                            flexShrink: 0,
                          }}>
                            <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', background: colors.bgCard }}>
                              <Image src={photo.clientAvatar} alt={photo.client} width={32} height={32} style={{ objectFit: 'cover', width: '100%', height: '100%' }} />
                            </div>
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: colors.textPrimary, letterSpacing: '-0.005em' }}>{photo.client}</div>
                            <div style={{ fontSize: '0.74rem', color: colors.textSecondary, marginTop: 1, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <i className="bi bi-calendar3" style={{ fontSize: 10, color: '#F20C8F' }} />
                              {photo.date}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1.1rem', textAlign: 'center' }}>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: 5,
                          padding: '0.28rem 0.7rem',
                          background: 'linear-gradient(135deg, #083A85 0%, #F20C8F 130%)',
                          color: 'white',
                          borderRadius: 9999,
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          letterSpacing: '-0.005em',
                          boxShadow: '0 4px 10px rgba(8,58,133,0.28)',
                        }}>
                          <i className="bi bi-images" style={{ fontSize: 11 }} />
                          {photo.photoCount}
                        </span>
                      </td>
                      <td style={{ padding: '0.9rem 1.1rem', textAlign: 'center' }}>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          background: photo.sharedWithClient
                            ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                            : 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                          padding: '0.28rem 0.7rem',
                          borderRadius: 9999,
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                          color: '#fff',
                          boxShadow: photo.sharedWithClient
                            ? '0 4px 10px rgba(16,185,129,0.28)'
                            : '0 4px 10px rgba(245,158,11,0.28)',
                        }}>
                          <i className={`bi ${photo.sharedWithClient ? 'bi-check2-circle' : 'bi-lock-fill'}`} style={{ fontSize: 10 }} />
                          {photo.sharedWithClient ? 'Shared' : 'Private'}
                        </div>
                      </td>
                      <td style={{ padding: '0.9rem 1.1rem', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 5, justifyContent: 'center' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openMultiSelectView(photo);
                            }}
                            title="Browse photos"
                            style={{
                              width: 34, height: 34,
                              borderRadius: 9,
                              border: 'none',
                              background: 'linear-gradient(135deg, #083A85 0%, #F20C8F 130%)',
                              color: 'white',
                              cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              boxShadow: '0 4px 10px rgba(8,58,133,0.28)',
                              transition: 'transform 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                          >
                            <i className="bi bi-eye-fill" style={{ fontSize: 12 }} />
                          </button>
                          {photo.canSend !== false ? (
<button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSharePhoto(photo);
                              setShowShareModal(true);
                            }}
                            title="Send to client"
                            style={{
                              width: 34, height: 34,
                              borderRadius: 9,
                              border: 'none',
                              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                              color: 'white',
                              cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              boxShadow: '0 4px 10px rgba(16,185,129,0.28)',
                              transition: 'transform 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                          >
                            <i className="bi bi-send-fill" style={{ fontSize: 12 }} />
                          </button>
) : null}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPhoto(photo);
                              setShowEditModal(true);
                            }}
                            title="Edit"
                            style={{
                              width: 34, height: 34,
                              borderRadius: 9,
                              border: `1px solid ${colors.borderPrimary}`,
                              background: colors.bgTertiary,
                              color: colors.textPrimary,
                              cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              transition: 'border-color 0.15s, background-color 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(8,58,133,0.30)'; e.currentTarget.style.backgroundColor = 'rgba(8,58,133,0.05)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.borderPrimary; e.currentTarget.style.backgroundColor = colors.bgTertiary; }}
                          >
                            <i className="bi bi-pencil-fill" style={{ fontSize: 11, color: '#F20C8F' }} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteModal(photo);
                            }}
                            title="Delete"
                            style={{
                              width: 34, height: 34,
                              borderRadius: 9,
                              border: `1px solid ${actualTheme === 'dark' ? 'rgba(220,38,38,0.40)' : 'rgba(220,38,38,0.25)'}`,
                              background: actualTheme === 'dark' ? 'rgba(220,38,38,0.14)' : 'rgba(254,242,242,0.85)',
                              color: actualTheme === 'dark' ? '#FCA5A5' : '#DC2626',
                              cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              transition: 'all 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'transparent'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = actualTheme === 'dark' ? 'rgba(220,38,38,0.14)' : 'rgba(254,242,242,0.85)'; e.currentTarget.style.color = actualTheme === 'dark' ? '#FCA5A5' : '#DC2626'; e.currentTarget.style.borderColor = actualTheme === 'dark' ? 'rgba(220,38,38,0.40)' : 'rgba(220,38,38,0.25)'; }}
                          >
                            <i className="bi bi-trash3-fill" style={{ fontSize: 11 }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Loading / Error / Empty states */}
          {isLoadingAlbums && (
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '4rem 1.5rem',
              textAlign: 'center',
              border: `1px solid ${colors.borderPrimary}`,
              color: colors.textSecondary,
              fontSize: '0.95rem',
            }}>
              Loading your gallery…
            </div>
          )}
          {!isLoadingAlbums && albumsError && (
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '4rem 1.5rem',
              textAlign: 'center',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <i className="bi bi-exclamation-triangle" style={{ fontSize: '3rem', color: 'var(--g-error, #DC2626)', marginBottom: '1rem' }}></i>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: colors.textPrimary, margin: '0 0 0.5rem 0' }}>
                Couldn&apos;t load your gallery
              </h3>
              <p style={{ fontSize: '0.9rem', color: colors.textSecondary, margin: '0 0 1rem 0' }}>{albumsError}</p>
              <button
                onClick={fetchAlbums}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  border: `2px solid ${actualTheme === 'dark' ? '#60A5FA' : '#083A85'}`,
                  backgroundColor: actualTheme === 'dark' ? '#1E3A5F' : '#EBF5FF',
                  color: actualTheme === 'dark' ? '#60A5FA' : '#083A85',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Try again
              </button>
            </div>
          )}
          {!isLoadingAlbums && !albumsError && photos.length === 0 && (
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '4rem 1.5rem',
              textAlign: 'center',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <i className="bi bi-images" style={{ fontSize: '4rem', color: 'var(--g-text-muted, #D1D5DB)', marginBottom: '1rem' }}></i>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: '600',
                color: colors.textPrimary,
                margin: '0 0 0.5rem 0'
              }}>No albums yet</h3>
              <p style={{
                fontSize: '0.95rem',
                color: colors.textSecondary,
                margin: 0
              }}>Albums you create from completed events will appear here.</p>
            </div>
          )}
          {!isLoadingAlbums && !albumsError && photos.length > 0 && filteredPhotos.length === 0 && (
            <div style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '4rem 1.5rem',
              textAlign: 'center',
              border: `1px solid ${colors.borderPrimary}`
            }}>
              <i className="bi bi-images" style={{ fontSize: '4rem', color: 'var(--g-text-muted, #D1D5DB)', marginBottom: '1rem' }}></i>
              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: '600',
                color: colors.textPrimary,
                margin: '0 0 0.5rem 0'
              }}>No albums match your filters</h3>
              <p style={{
                fontSize: '0.95rem',
                color: colors.textSecondary,
                margin: 0
              }}>Try adjusting your filters or search query</p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
          onClick={() => { resetUploadForm(false); setShowUploadModal(false); }}
        >
          <div
            className="mobile-modal"
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '1rem',
              padding: '1.5rem',
              width: '500px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              paddingBottom: '3rem'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: '700',
                color: colors.textPrimary,
                margin: 0
              }}>Create New Album</h2>
              <button
                onClick={() => { resetUploadForm(false); setShowUploadModal(false); }}
                style={{
                  background: colors.bgTertiary,
                  border: `2px solid ${colors.borderPrimary}`,
                  cursor: 'pointer',
                  padding: '0.5rem',
                  borderRadius: '0.375rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: colors.textPrimary
                }}
              >
                <CloseIcon />
              </button>
            </div>

            {/* Draft Restored Notice */}
            {showDraftRestoredNotice && (
              <div style={{
                backgroundColor: '#ECFDF5',
                border: '1px solid #10B981',
                borderRadius: '0.5rem',
                padding: '0.75rem 1rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span style={{ color: '#047857', fontSize: '0.875rem', fontWeight: '500' }}>
                  Your previous draft has been restored
                </span>
              </div>
            )}

            {/* Upload Area */}
            <input
              type="file"
              id="file-upload"
              multiple
              accept="image/*"
              onChange={guardImageInput(handleFileSelect, 'delivery')}
              style={{ display: 'none' }}
            />
            <label
              htmlFor="file-upload"
              style={{
                display: 'block',
                border: '2px dashed #D1D5DB',
                borderRadius: '0.75rem',
                padding: '2.5rem 1.5rem',
                textAlign: 'center',
                marginBottom: '1.5rem',
                backgroundColor: colors.bgTertiary,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#DBEAFE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem auto'
              }}>
                <i className="bi bi-cloud-upload" style={{ fontSize: '1.75rem', color: '#2563EB' }}></i>
              </div>
              <p style={{
                fontSize: '0.95rem',
                color: colors.textPrimary,
                margin: '0 0 0.5rem 0',
                fontWeight: '500'
              }}>
                {selectedFiles && selectedFiles.length > 0
                  ? `${selectedFiles.length} file(s) selected`
                  : 'Click to upload photos'}
              </p>
              <p style={{
                fontSize: '0.8rem',
                color: colors.textSecondary,
                margin: 0
              }}>PNG, JPG, GIF up to 10MB each</p>
            </label>

            {/* Cover Photo Selection */}
            {uploadedImagePreviews.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.75rem'
                }}>Select Cover Photo *</label>
                <p style={{
                  fontSize: '0.8rem',
                  color: colors.textSecondary,
                  margin: '0 0 0.75rem 0'
                }}>Click on an image to set it as the album cover</p>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))',
                  gap: '0.5rem',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  padding: '0.5rem',
                  backgroundColor: colors.bgTertiary,
                  borderRadius: '0.5rem',
                  border: `1px solid ${colors.borderPrimary}`
                }}>
                  {uploadedImagePreviews.map((preview, index) => (
                    <div
                      key={index}
                      onClick={() => setSelectedCoverIndex(index)}
                      style={{
                        position: 'relative',
                        aspectRatio: '1',
                        borderRadius: '0.375rem',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        border: selectedCoverIndex === index ? '3px solid #083A85' : '2px solid transparent',
                        boxShadow: selectedCoverIndex === index ? '0 0 0 2px rgba(8, 58, 133, 0.2)' : 'none',
                        transition: 'all 0.2s'
                      }}
                    >
                      <Image
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        fill
                        style={{ objectFit: 'cover' }}
                      />
                      {selectedCoverIndex === index && (
                        <div style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          backgroundColor: '#083A85',
                          borderRadius: '50%',
                          width: '20px',
                          height: '20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17L4 12" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      )}
                      {selectedCoverIndex === index && (
                        <div style={{
                          position: 'absolute',
                          bottom: '0',
                          left: '0',
                          right: '0',
                          backgroundColor: 'rgba(8, 58, 133, 0.9)',
                          padding: '2px 4px',
                          textAlign: 'center'
                        }}>
                          <span style={{ fontSize: '0.65rem', color: 'white', fontWeight: '600' }}>COVER</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.5rem'
                }}>Album Title *</label>
                <input
                  type="text"
                  placeholder="Enter album title"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: `2px solid ${colors.borderPrimary}`,
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    outline: 'none',
                    color: colors.textPrimary,
                    backgroundColor: colors.bgCard,
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.5rem'
                }}>Category *</label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: `2px solid ${colors.borderPrimary}`,
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    outline: 'none',
                    color: colors.textPrimary,
                    backgroundColor: colors.bgCard,
                    cursor: 'pointer'
                  }}
                >
                  <option value="">Select category</option>
                  <option value="wedding">Wedding</option>
                  <option value="portrait">Portrait</option>
                  <option value="event">Event</option>
                  <option value="product">Product</option>
                  <option value="fashion">Fashion</option>
                  <option value="architecture">Architecture</option>
                </select>
              </div>

              {/* Client Selection */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.5rem'
                }}>Select Client *</label>
                <p style={{ fontSize: '0.8rem', color: colors.textSecondary, marginBottom: '0.5rem' }}>Select a client you&apos;ve worked with</p>
                <div style={{
                  border: `2px solid ${colors.borderPrimary}`,
                  borderRadius: '0.5rem',
                  maxHeight: '180px',
                  overflowY: 'auto',
                  backgroundColor: colors.bgCard
                }}>
                  {clients.map((client) => (
                    <label
                      key={client.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.625rem',
                        cursor: 'pointer',
                        borderBottom: `1px solid ${colors.borderPrimary}`,
                        backgroundColor: uploadClientId === client.id ? (actualTheme === 'dark' ? '#1E3A5F' : '#F0F9FF') : colors.bgCard
                      }}
                    >
                      <input
                        type="radio"
                        name="upload-client"
                        value={client.id}
                        checked={uploadClientId === client.id}
                        onChange={() => setUploadClientId(client.id)}
                        style={{ width: '16px', height: '16px', accentColor: '#083A85' }}
                      />
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        flexShrink: 0,
                        position: 'relative'
                      }}>
                        <Image
                          src={client.profileImage}
                          alt={`${client.firstName} ${client.lastName}`}
                          fill
                          style={{ objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: '500', color: colors.textPrimary }}>
                          {client.firstName} {client.lastName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: colors.textSecondary }}>{client.email}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="upload-featured"
                    checked={uploadFeatured}
                    onChange={(e) => setUploadFeatured(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#083A85' }}
                  />
                  <label htmlFor="upload-featured" style={{ fontSize: '0.875rem', color: colors.textPrimary, cursor: 'pointer' }}>
                    Mark as featured
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="upload-shared"
                    checked={uploadShared}
                    onChange={(e) => setUploadShared(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#059669' }}
                  />
                  <label htmlFor="upload-shared" style={{ fontSize: '0.875rem', color: colors.textPrimary, cursor: 'pointer' }}>
                    Share with client
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{
              display: 'flex',
              gap: '0.75rem',
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: `1px solid ${colors.borderPrimary}`
            }}>
              <button
                onClick={() => {
                  resetUploadForm();
                  setShowUploadModal(false);
                }}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  backgroundColor: colors.bgTertiary,
                  border: `2px solid ${colors.borderPrimary}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  backgroundColor: '#083A85',
                  border: '2px solid #062a63',
                  borderRadius: '0.5rem',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem'
                }}
              >
                <i className="bi bi-plus-lg"></i>
                Create Album
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Photo Modal */}
      {showViewModal && selectedPhoto && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
          onClick={() => setShowViewModal(false)}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '1rem',
              width: '600px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cover Image */}
            <div style={{ position: 'relative', height: '300px', overflow: 'hidden' }}>
              <Image
                src={selectedPhoto.thumbnail}
                alt={selectedPhoto.title}
                fill
                style={{ objectFit: 'cover' }}
              />
              <button
                onClick={() => setShowViewModal(false)}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: colors.bgTertiary,
                  border: `2px solid ${colors.borderPrimary}`,
                  cursor: 'pointer',
                  padding: '0.5rem',
                  borderRadius: '0.375rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: colors.textPrimary
                }}
              >
                <CloseIcon />
              </button>
              {selectedPhoto.featured && (
                <div style={{
                  position: 'absolute',
                  top: '1rem',
                  left: '1rem',
                  backgroundColor: '#FCD34D',
                  color: 'var(--g-warning, #92400E)',
                  padding: '0.375rem 0.75rem',
                  borderRadius: '0.5rem',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem'
                }}>
                  <i className="bi bi-star-fill"></i>
                  Featured
                </div>
              )}
            </div>

            {/* Content */}
            <div style={{ padding: '1.5rem' }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: colors.textPrimary, margin: 0 }}>{selectedPhoto.title}</h2>
                  <span style={{
                    display: 'inline-block',
                    padding: '0.25rem 0.625rem',
                    backgroundColor: '#DBEAFE',
                    color: '#1E40AF',
                    borderRadius: '0.375rem',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    marginTop: '0.5rem'
                  }}>{selectedPhoto.category}</span>
                </div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem',
                  backgroundColor: selectedPhoto.sharedWithClient
                    ? (actualTheme === 'dark' ? '#064E3B' : '#D1FAE5')
                    : (actualTheme === 'dark' ? '#78350F' : '#FEF3C7'),
                  padding: '0.375rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: '500',
                  color: selectedPhoto.sharedWithClient
                    ? (actualTheme === 'dark' ? '#6EE7B7' : '#065F46')
                    : (actualTheme === 'dark' ? '#FCD34D' : '#92400E')
                }}>
                  <i className={`bi ${selectedPhoto.sharedWithClient ? 'bi-check-circle-fill' : 'bi-lock-fill'}`}></i>
                  {selectedPhoto.sharedWithClient ? 'Shared' : 'Private'}
                </div>
              </div>

              {/* Client Info */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '1rem',
                backgroundColor: colors.bgTertiary,
                borderRadius: '0.75rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                  <Image
                    src={selectedPhoto.clientAvatar}
                    alt={selectedPhoto.client}
                    width={48}
                    height={48}
                    style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: '600', color: colors.textPrimary }}>{selectedPhoto.client}</div>
                  <div style={{ fontSize: '0.85rem', color: colors.textSecondary }}>{selectedPhoto.date}</div>
                </div>
              </div>

              {/* Stats */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '0.75rem',
                marginBottom: '1.25rem'
              }}>
                <div style={{ textAlign: 'center', padding: '0.75rem', backgroundColor: colors.bgTertiary, borderRadius: '0.5rem' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: '700', color: actualTheme === 'dark' ? '#60A5FA' : '#083A85' }}>{selectedPhoto.photoCount}</div>
                  <div style={{ fontSize: '0.75rem', color: colors.textSecondary }}>Photos</div>
                </div>
                <div style={{ textAlign: 'center', padding: '0.75rem', backgroundColor: colors.bgTertiary, borderRadius: '0.5rem' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--g-success, #10B981)' }}>{formatNumber(selectedPhoto.downloads)}</div>
                  <div style={{ fontSize: '0.75rem', color: colors.textSecondary }}>Downloads</div>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    openMultiSelectView(selectedPhoto);
                  }}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    borderRadius: '0.5rem',
                    border: '2px solid #062a63',
                    backgroundColor: '#083A85',
                    color: 'white',
                    fontSize: '0.95rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#062D6B';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#083A85';
                  }}
                >
                  <ImageIcon />
                  Browse Photos
                </button>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    onClick={() => {
                      setShowViewModal(false);
                      setShowEditModal(true);
                    }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      border: `2px solid ${colors.borderPrimary}`,
                      backgroundColor: colors.bgTertiary,
                      color: colors.textPrimary,
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <i className="bi bi-pencil"></i>
                    Edit Album
                  </button>
                  {selectedPhoto.canSend !== false ? (
<button
                    onClick={() => {
                      setSharePhoto(selectedPhoto);
                      setShowShareModal(true);
                    }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      border: '2px solid #16A34A',
                      backgroundColor: '#F0FDF4',
                      color: 'var(--g-success, #16A34A)',
                      fontSize: '0.9rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <SendIcon />
                    Send to Client
                  </button>
) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Photo Modal */}
      {showEditModal && selectedPhoto && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
          onClick={() => setShowEditModal(false)}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '1rem',
              padding: '1.5rem',
              width: '500px',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: '700',
                color: colors.textPrimary,
                margin: 0
              }}>Edit Album</h2>
              <button
                onClick={() => setShowEditModal(false)}
                style={{
                  background: colors.bgTertiary,
                  border: `2px solid ${colors.borderPrimary}`,
                  cursor: 'pointer',
                  padding: '0.5rem',
                  borderRadius: '0.375rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: colors.textPrimary
                }}
              >
                <CloseIcon />
              </button>
            </div>

            {/* Preview Image */}
            <div style={{ position: 'relative', height: '160px', borderRadius: '0.75rem', overflow: 'hidden', marginBottom: '1.5rem' }}>
              <Image
                src={selectedPhoto.thumbnail}
                alt={selectedPhoto.title}
                fill
                style={{ objectFit: 'cover' }}
              />
            </div>

            {/* Form Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.5rem'
                }}>Title</label>
                <input
                  type="text"
                  defaultValue={selectedPhoto.title}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: `2px solid ${colors.borderPrimary}`,
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    outline: 'none',
                    color: colors.textPrimary,
                    backgroundColor: colors.bgCard,
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.5rem'
                }}>Category</label>
                <select
                  defaultValue={selectedPhoto.category.toLowerCase()}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: `2px solid ${colors.borderPrimary}`,
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    outline: 'none',
                    color: colors.textPrimary,
                    backgroundColor: colors.bgCard,
                    cursor: 'pointer'
                  }}
                >
                  <option value="wedding">Wedding</option>
                  <option value="portrait">Portrait</option>
                  <option value="event">Event</option>
                  <option value="product">Product</option>
                  <option value="fashion">Fashion</option>
                  <option value="architecture">Architecture</option>
                </select>
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  marginBottom: '0.5rem'
                }}>Client</label>
                <input
                  type="text"
                  defaultValue={selectedPhoto.client}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: `2px solid ${colors.borderPrimary}`,
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    outline: 'none',
                    color: colors.textPrimary,
                    backgroundColor: colors.bgCard,
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="edit-featured"
                    defaultChecked={selectedPhoto.featured}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#083A85' }}
                  />
                  <label htmlFor="edit-featured" style={{ fontSize: '0.875rem', color: colors.textPrimary, cursor: 'pointer' }}>
                    Mark as featured
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="edit-shared"
                    checked={selectedPhoto.sharedWithClient}
                    onChange={() => toggleShareStatus(selectedPhoto.id)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#059669' }}
                  />
                  <label htmlFor="edit-shared" style={{ fontSize: '0.875rem', color: colors.textPrimary, cursor: 'pointer' }}>
                    Share with client
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{
              display: 'flex',
              gap: '0.75rem',
              marginTop: '1.5rem',
              paddingTop: '1.5rem',
              borderTop: `1px solid ${colors.borderPrimary}`
            }}>
              <button
                onClick={() => setShowEditModal(false)}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  backgroundColor: colors.bgTertiary,
                  border: `2px solid ${colors.borderPrimary}`,
                  borderRadius: '0.5rem',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: colors.textPrimary,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  console.log('Saving album changes...');
                  setShowEditModal(false);
                }}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  backgroundColor: '#083A85',
                  border: '2px solid #062a63',
                  borderRadius: '0.5rem',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && sharePhoto && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => { setShowShareModal(false); setMaxImagesLimit(''); }}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '1.5rem',
              maxWidth: '500px',
              width: '90%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: colors.textPrimary, margin: 0 }}>Send Album to Client</h3>
              <button
                onClick={() => { setShowShareModal(false); setMaxImagesLimit(''); }}
                style={{
                  background: colors.bgTertiary,
                  border: `2px solid ${colors.borderSecondary}`,
                  cursor: 'pointer',
                  padding: '0.5rem',
                  borderRadius: '0.375rem',
                  color: colors.textPrimary,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <CloseIcon />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', padding: '0.75rem', backgroundColor: colors.bgTertiary, borderRadius: '0.5rem' }}>
              <div style={{ position: 'relative', width: '60px', height: '40px', borderRadius: '0.25rem', overflow: 'hidden' }}>
                <Image src={sharePhoto.thumbnail} alt={sharePhoto.title} fill style={{ objectFit: 'cover' }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600', color: colors.textPrimary, fontSize: '0.9rem' }}>{sharePhoto.title}</div>
                <div style={{ fontSize: '0.8rem', color: colors.textSecondary }}>{sharePhoto.photoCount} photos • {sharePhoto.client}</div>
              </div>
            </div>

            {/* Send to Client Section */}
            {(() => {
              const dedicatedClient = clients.find(c => c.id === sharePhoto.clientId);
              return dedicatedClient ? (
                <div style={{
                  backgroundColor: actualTheme === 'dark' ? '#064E3B' : '#F0FDF4',
                  border: `1px solid ${actualTheme === 'dark' ? '#065F46' : '#BBF7D0'}`,
                  borderRadius: '0.5rem',
                  padding: '1rem'
                }}>
                  <div style={{ fontSize: '0.85rem', color: colors.textSecondary, marginBottom: '0.75rem' }}>
                    Send this album to the event client:
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', padding: '0.75rem', backgroundColor: colors.bgCard, borderRadius: '0.5rem', border: `1px solid ${actualTheme === 'dark' ? '#065F46' : '#BBF7D0'}` }}>
                    <div style={{ position: 'relative', width: '44px', height: '44px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                      <Image
                        src={dedicatedClient.profileImage}
                        alt={`${dedicatedClient.firstName} ${dedicatedClient.lastName}`}
                        fill
                        style={{ objectFit: 'cover' }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: '600', color: colors.textPrimary }}>
                        {dedicatedClient.firstName} {dedicatedClient.lastName}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: colors.textSecondary }}>{dedicatedClient.email}</div>
                    </div>
                    <div style={{ color: 'var(--g-success, #16A34A)' }}>
                      <CheckCircleIcon />
                    </div>
                  </div>

                  {/* Maximum Images Input */}
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: '500', color: colors.textPrimary, marginBottom: '0.5rem' }}>
                      Maximum Images to Select *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={maxImagesLimit}
                      onChange={(e) => setMaxImagesLimit(e.target.value)}
                      placeholder="Enter number of maximum images to be selected"
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: `2px solid ${colors.borderPrimary}`,
                        borderRadius: '0.5rem',
                        fontSize: '0.9rem',
                        color: colors.textPrimary,
                        backgroundColor: colors.bgCard,
                        outline: 'none'
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#F20C8F';
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(242, 12, 143, 0.1)';
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = colors.borderPrimary;
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    />
                    <p style={{ fontSize: '0.75rem', color: colors.textSecondary, margin: '0.5rem 0 0' }}>
                      The client will be able to select up to this many images for their photobook.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      if (!maxImagesLimit || isNaN(parseInt(maxImagesLimit)) || parseInt(maxImagesLimit) < 1) {
                        setNotificationModal({ show: true, title: 'Required', message: 'Please enter a valid maximum number of images.', type: 'warning' });
                        return;
                      }
                      setSelectedClientId(dedicatedClient.id);
                      setShareType('album');
                      // Simulate sending with max images
                      setShowShareModal(false);
                      setNotificationModal({ show: true, title: 'Album Sent', message: `Album "${sharePhoto.title}" has been sent to ${dedicatedClient.firstName} ${dedicatedClient.lastName} with a limit of ${maxImagesLimit} images!`, type: 'success' });
                      setMaxImagesLimit('');
                    }}
                    disabled={!maxImagesLimit || isNaN(parseInt(maxImagesLimit)) || parseInt(maxImagesLimit) < 1}
                    style={{
                      width: '100%',
                      padding: '0.875rem 1rem',
                      border: 'none',
                      borderRadius: '0.5rem',
                      backgroundColor: (!maxImagesLimit || isNaN(parseInt(maxImagesLimit)) || parseInt(maxImagesLimit) < 1) ? '#9CA3AF' : '#16A34A',
                      color: 'white',
                      fontSize: '0.95rem',
                      fontWeight: '600',
                      cursor: (!maxImagesLimit || isNaN(parseInt(maxImagesLimit)) || parseInt(maxImagesLimit) < 1) ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s',
                      opacity: (!maxImagesLimit || isNaN(parseInt(maxImagesLimit)) || parseInt(maxImagesLimit) < 1) ? 0.6 : 1
                    }}
                    onMouseEnter={(e) => {
                      if (maxImagesLimit && !isNaN(parseInt(maxImagesLimit)) && parseInt(maxImagesLimit) >= 1) {
                        e.currentTarget.style.backgroundColor = '#15803D';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (maxImagesLimit && !isNaN(parseInt(maxImagesLimit)) && parseInt(maxImagesLimit) >= 1) {
                        e.currentTarget.style.backgroundColor = '#16A34A';
                      }
                    }}
                  >
                    <SendIcon />
                    Send Album to {dedicatedClient.firstName}
                  </button>
                </div>
              ) : (
                <div style={{
                  backgroundColor: actualTheme === 'dark' ? '#7F1D1D' : '#FEF2F2',
                  border: `1px solid ${actualTheme === 'dark' ? '#991B1B' : '#FECACA'}`,
                  borderRadius: '0.5rem',
                  padding: '1rem',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '0.9rem', color: actualTheme === 'dark' ? '#FCA5A5' : '#DC2626' }}>No client assigned to this album</div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Client Selector Modal - For sending selected images from multi-select view */}
      {showClientSelector && multiSelectAlbum && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100
          }}
          onClick={closeClientSelector}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '0.75rem',
              padding: '1.5rem',
              maxWidth: '450px',
              width: '90%',
              maxHeight: '80vh',
              overflowY: 'auto',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {!shareToClientSuccess ? (
              (() => {
                const dedicatedClient = clients.find(c => c.id === multiSelectAlbum.clientId);
                return dedicatedClient ? (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: colors.textPrimary, margin: 0 }}>
                        Send {selectedImages.length} Image(s) to Event Client
                      </h3>
                      <button
                        onClick={closeClientSelector}
                        style={{
                          background: colors.bgTertiary,
                          border: `2px solid ${colors.borderPrimary}`,
                          cursor: 'pointer',
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          color: colors.textPrimary,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <CloseIcon />
                      </button>
                    </div>

                    <p style={{ fontSize: '0.875rem', color: colors.textSecondary, marginBottom: '1rem' }}>
                      Send the selected images to the event client:
                    </p>

                    {/* Dedicated Client Display */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      marginBottom: '1.25rem',
                      padding: '0.75rem',
                      backgroundColor: '#F0FDF4',
                      borderRadius: '0.5rem',
                      border: '2px solid #16A34A'
                    }}>
                      <div style={{ position: 'relative', width: '44px', height: '44px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                        <Image
                          src={dedicatedClient.profileImage}
                          alt={`${dedicatedClient.firstName} ${dedicatedClient.lastName}`}
                          fill
                          style={{ objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: '600', color: colors.textPrimary }}>
                          {dedicatedClient.firstName} {dedicatedClient.lastName}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: colors.textSecondary }}>{dedicatedClient.email}</div>
                      </div>
                      <div style={{ color: 'var(--g-success, #16A34A)' }}>
                        <CheckCircleIcon />
                      </div>
                    </div>

                    {/* Send Button */}
                    <button
                      onClick={() => {
                        setSelectedClientId(dedicatedClient.id);
                        handleShareToClient();
                      }}
                      style={{
                        width: '100%',
                        padding: '0.875rem 1rem',
                        border: 'none',
                        borderRadius: '0.5rem',
                        backgroundColor: '#16A34A',
                        color: 'white',
                        fontSize: '0.95rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#15803D';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#16A34A';
                      }}
                    >
                      <SendIcon />
                      Send {selectedImages.length} Image(s) to {dedicatedClient.firstName}
                    </button>
                  </>
                ) : (
                  <div style={{
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderRadius: '0.5rem',
                    padding: '1rem',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--g-error, #DC2626)' }}>No client assigned to this album</div>
                  </div>
                );
              })()
            ) : (
              /* Success State */
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: '#F0FDF4',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem auto'
                }}>
                  <CheckCircleIcon />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: '#166534', margin: '0 0 0.5rem 0' }}>
                  Sent Successfully!
                </h3>
                <p style={{ fontSize: '0.9rem', color: colors.textSecondary, margin: 0 }}>
                  {clients.find(c => c.id === multiSelectAlbum?.clientId)?.firstName} will receive a notification with the selected images.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modern Image Viewer Modal */}
      {showImageViewer && viewerAlbum && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 2000
          }}
          onKeyDown={handleKeyDown}
          tabIndex={0}
        >
          {/* Header */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1rem 1.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '0.5rem',
                  overflow: 'hidden',
                  position: 'relative'
                }}>
                  <Image
                    src={viewerAlbum.thumbnail}
                    alt={viewerAlbum.title}
                    fill
                    style={{ objectFit: 'cover' }}
                  />
                </div>
                <div>
                  <h3 style={{
                    fontSize: '1rem',
                    fontWeight: '600',
                    color: 'white',
                    margin: 0
                  }}>{viewerAlbum.title}</h3>
                  <p style={{
                    fontSize: '0.8rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    margin: 0
                  }}>{viewerAlbum.client}</p>
                </div>
              </div>
              <span style={{
                backgroundColor: 'rgba(8, 58, 133, 0.8)',
                color: 'white',
                padding: '0.375rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.8rem',
                fontWeight: '500'
              }}>
                {currentImageIndex + 1} of {viewerAlbum.images.length}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                onClick={handleDownloadCurrentImage}
                style={{
                  padding: '0.625rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '0.5rem',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(8, 58, 133, 0.8)';
                  e.currentTarget.style.borderColor = '#083A85';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                }}
                title="Download image"
              >
                <DownloadIcon />
              </button>
              <button
                onClick={closeImageViewer}
                style={{
                  padding: '0.625rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  borderRadius: '0.5rem',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
              >
                <CloseIcon />
              </button>
            </div>
          </div>

          {/* Main Image Area */}
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: '2rem',
            minHeight: 0
          }}>
            {/* Previous Button */}
            <button
              onClick={goToPrevImage}
              style={{
                position: 'absolute',
                left: '1.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
                zIndex: 10
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(8, 58, 133, 0.8)';
                e.currentTarget.style.borderColor = '#083A85';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
              }}
            >
              <ChevronLeftIcon />
            </button>

            {/* Image Display */}
            <div style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 100px'
            }}>
              <div style={{
                width: 'min(calc(100vh - 160px), calc(100vw - 250px))',
                height: 'min(calc(100vh - 160px), calc(100vw - 250px))',
                position: 'relative',
                borderRadius: '0.5rem',
                overflow: 'hidden',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
              }}>
                <Image
                  src={viewerAlbum.images[currentImageIndex]}
                  alt={`${viewerAlbum.title} - Image ${currentImageIndex + 1}`}
                  fill
                  style={{
                    objectFit: 'cover',
                  }}
                />
              </div>
            </div>

            {/* Next Button */}
            <button
              onClick={goToNextImage}
              style={{
                position: 'absolute',
                right: '1.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
                zIndex: 10
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(8, 58, 133, 0.8)';
                e.currentTarget.style.borderColor = '#083A85';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
              }}
            >
              <ChevronRightIcon />
            </button>
          </div>

          {/* Thumbnail Strip */}
          <div style={{
            padding: '1rem 1.5rem 1.5rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            backgroundColor: 'rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              display: 'flex',
              gap: '0.75rem',
              overflowX: 'auto',
              paddingBottom: '0.5rem',
              justifyContent: 'center'
            }}>
              {viewerAlbum.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  style={{
                    position: 'relative',
                    width: '80px',
                    height: '60px',
                    borderRadius: '0.5rem',
                    overflow: 'hidden',
                    border: currentImageIndex === index
                      ? '3px solid #083A85'
                      : '3px solid transparent',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'all 0.2s',
                    opacity: currentImageIndex === index ? 1 : 0.6,
                    transform: currentImageIndex === index ? 'scale(1.05)' : 'scale(1)'
                  }}
                  onMouseEnter={(e) => {
                    if (currentImageIndex !== index) {
                      e.currentTarget.style.opacity = '0.9';
                      e.currentTarget.style.borderColor = 'rgba(8, 58, 133, 0.5)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (currentImageIndex !== index) {
                      e.currentTarget.style.opacity = '0.6';
                      e.currentTarget.style.borderColor = 'transparent';
                    }
                  }}
                >
                  <Image
                    src={image}
                    alt={`Thumbnail ${index + 1}`}
                    fill
                    style={{ objectFit: 'cover' }}
                  />
                  {currentImageIndex === index && (
                    <div style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: '3px',
                      backgroundColor: '#083A85'
                    }} />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Select Gallery View Modal */}
      {showMultiSelectView && multiSelectAlbum && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1001
          }}
          onClick={closeMultiSelectView}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1rem 1.5rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              backgroundColor: 'rgba(0, 0, 0, 0.5)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: '700',
                color: 'white',
                margin: 0
              }}>{multiSelectAlbum.title}</h2>
              <span style={{
                fontSize: '0.875rem',
                color: 'rgba(255, 255, 255, 0.7)'
              }}>({multiSelectAlbum.images.length} photos)</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {/* Select Mode Toggle */}
              <button
                onClick={() => {
                  setIsSelectMode(!isSelectMode);
                  if (isSelectMode) {
                    setSelectedImages([]);
                  }
                }}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid',
                  borderColor: isSelectMode ? '#16A34A' : 'rgba(255, 255, 255, 0.3)',
                  backgroundColor: isSelectMode ? '#16A34A' : 'transparent',
                  color: 'white',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s'
                }}
              >
                <GridIcon active={false} />
                {isSelectMode ? 'Exit Select Mode' : 'Select Mode'}
              </button>

              {/* Close Button */}
              <button
                onClick={closeMultiSelectView}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  cursor: 'pointer',
                  padding: '0.5rem',
                  borderRadius: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
              >
                <CloseIcon />
              </button>
            </div>
          </div>

          {/* Selection Controls (visible when in select mode) */}
          {isSelectMode && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem 1.5rem',
                backgroundColor: 'rgba(22, 163, 74, 0.1)',
                borderBottom: '1px solid rgba(22, 163, 74, 0.3)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: 'var(--g-success, #16A34A)'
                }}>
                  {selectedImages.length} of {multiSelectAlbum.images.length} selected
                </span>
                <button
                  onClick={selectAllImages}
                  style={{
                    padding: '0.375rem 0.75rem',
                    borderRadius: '0.375rem',
                    border: '1px solid #16A34A',
                    backgroundColor: 'transparent',
                    color: 'var(--g-success, #16A34A)',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(22, 163, 74, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  Select All
                </button>
                <button
                  onClick={deselectAllImages}
                  style={{
                    padding: '0.375rem 0.75rem',
                    borderRadius: '0.375rem',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    backgroundColor: 'transparent',
                    color: 'rgba(255, 255, 255, 0.7)',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  Deselect All
                </button>
              </div>

              {/* Bulk Actions */}
              {selectedImages.length > 0 && (
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    onClick={handleBulkDownload}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '0.5rem',
                      border: 'none',
                      backgroundColor: '#083A85',
                      color: 'white',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#062D6B';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#083A85';
                    }}
                  >
                    <DownloadIcon />
                    Download ({selectedImages.length})
                  </button>
                  {multiSelectAlbum?.canSend !== false ? (
<button
                    onClick={handleBulkShareToClient}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '0.5rem',
                      border: 'none',
                      backgroundColor: '#16A34A',
                      color: 'white',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#15803D';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#16A34A';
                    }}
                  >
                    <SendIcon />
                    Send to Client ({selectedImages.length})
                  </button>
) : null}
                  <button
                    onClick={handleBulkDelete}
                    style={{
                      padding: '0.5rem 1rem',
                      borderRadius: '0.5rem',
                      border: 'none',
                      backgroundColor: '#DC2626',
                      color: 'white',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#B91C1C';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#DC2626';
                    }}
                  >
                    <i className="bi bi-trash" style={{ fontSize: '0.9rem' }}></i>
                    Delete ({selectedImages.length})
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Image Grid */}
          <div
            className="mobile-browse-modal-content"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '1.5rem',
              paddingBottom: '5rem'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-browse-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '1rem',
              paddingBottom: '3rem'
            }}>
              {multiSelectAlbum.images.map((image, index) => (
                <div
                  key={index}
                  style={{
                    position: 'relative',
                    aspectRatio: '1',
                    borderRadius: '0.75rem',
                    overflow: 'hidden',
                    cursor: isSelectMode ? 'pointer' : 'default',
                    border: selectedImages.includes(index)
                      ? '3px solid #16A34A'
                      : '3px solid transparent',
                    transition: 'all 0.2s',
                    transform: selectedImages.includes(index) ? 'scale(0.98)' : 'scale(1)'
                  }}
                  onClick={() => {
                    if (isSelectMode) {
                      toggleImageSelection(index);
                    } else {
                      // Open in image viewer (hide multi-select view but keep state)
                      setShowMultiSelectView(false);
                      openImageViewer(multiSelectAlbum, index);
                    }
                  }}
                >
                  <Image
                    src={image}
                    alt={`${multiSelectAlbum.title} - Image ${index + 1}`}
                    fill
                    style={{ objectFit: 'cover' }}
                  />

                  {/* Selection Overlay */}
                  {isSelectMode && (
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: selectedImages.includes(index)
                        ? 'rgba(22, 163, 74, 0.3)'
                        : 'rgba(0, 0, 0, 0.2)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'flex-start',
                      padding: '0.75rem',
                      transition: 'all 0.2s'
                    }}>
                      <div style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        border: selectedImages.includes(index)
                          ? 'none'
                          : '2px solid rgba(255, 255, 255, 0.8)',
                        backgroundColor: selectedImages.includes(index)
                          ? '#16A34A'
                          : 'rgba(0, 0, 0, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '0.9rem',
                        fontWeight: '600'
                      }}>
                        {selectedImages.includes(index) ? (
                          <i className="bi bi-check" style={{ fontSize: '1.1rem' }}></i>
                        ) : (
                          <span style={{ fontSize: '0.75rem' }}>{index + 1}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Hover Actions (when not in select mode) */}
                  {!isSelectMode && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        padding: '1rem 0.75rem 0.75rem',
                        background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.8))',
                        display: 'flex',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        opacity: 0,
                        transition: 'opacity 0.2s'
                      }}
                      className="image-hover-actions"
                      onMouseEnter={(e) => {
                        e.currentTarget.style.opacity = '1';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.opacity = '0';
                      }}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // Hide multi-select view but keep state to return to it
                          setShowMultiSelectView(false);
                          openImageViewer(multiSelectAlbum, index);
                        }}
                        style={{
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          border: 'none',
                          backgroundColor: 'rgba(255, 255, 255, 0.9)',
                          color: colors.textPrimary,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="View"
                      >
                        <EyeIcon />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const link = document.createElement('a');
                          link.href = image;
                          link.download = `${multiSelectAlbum.title}-${index + 1}.jpg`;
                          link.target = '_blank';
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        style={{
                          padding: '0.5rem',
                          borderRadius: '0.375rem',
                          border: 'none',
                          backgroundColor: '#083A85',
                          color: 'white',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Download"
                      >
                        <DownloadIcon />
                      </button>
                    </div>
                  )}

                  {/* Image Number Badge */}
                  {!isSelectMode && (
                    <div style={{
                      position: 'absolute',
                      top: '0.5rem',
                      right: '0.5rem',
                      backgroundColor: 'rgba(0, 0, 0, 0.6)',
                      color: 'white',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '0.25rem',
                      fontSize: '0.75rem',
                      fontWeight: '500'
                    }}>
                      {index + 1}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Footer with Album Info */}
          <div
            style={{
              padding: '1rem 1.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                  <Image
                    src={multiSelectAlbum.clientAvatar}
                    alt={multiSelectAlbum.client}
                    width={32}
                    height={32}
                    style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                  />
                </div>
                <span style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.875rem' }}>
                  {multiSelectAlbum.client}
                </span>
              </div>
              <span style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.875rem' }}>
                {multiSelectAlbum.date}
              </span>
              <span style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '0.875rem' }}>
                {multiSelectAlbum.category}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255, 255, 255, 0.7)' }}>
              <DownloadIcon />
              <span style={{ fontSize: '0.875rem' }}>{formatNumber(multiSelectAlbum.downloads)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && albumToDelete && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '1rem'
          }}
          onClick={cancelDeleteAlbum}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '1rem',
              padding: '1.5rem',
              width: '400px',
              maxWidth: '90%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning Icon */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              marginBottom: '1rem'
            }}>
              <div style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: '2rem', color: 'var(--g-error, #DC2626)' }}></i>
              </div>
            </div>

            {/* Modal Header */}
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: '700',
              color: colors.textPrimary,
              margin: 0,
              marginBottom: '0.75rem',
              textAlign: 'center'
            }}>Delete Album</h2>

            {/* Modal Content */}
            <p style={{
              fontSize: '0.95rem',
              color: colors.textSecondary,
              margin: 0,
              marginBottom: '0.5rem',
              textAlign: 'center',
              lineHeight: '1.5'
            }}>
              Are you sure you want to delete <strong style={{ color: colors.textPrimary }}>&quot;{albumToDelete.title}&quot;</strong>?
            </p>
            <p style={{
              fontSize: '0.85rem',
              color: 'var(--g-error, #DC2626)',
              margin: 0,
              marginBottom: '1.5rem',
              textAlign: 'center',
              fontWeight: '500'
            }}>
              This action cannot be undone. All {albumToDelete.photoCount} photos will be permanently removed.
            </p>

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              gap: '0.75rem'
            }}>
              <button
                onClick={cancelDeleteAlbum}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #D1D5DB',
                  backgroundColor: colors.bgCard,
                  color: colors.textPrimary,
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteAlbum}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #DC2626',
                  backgroundColor: '#DC2626',
                  color: 'white',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s'
                }}
              >
                <i className="bi bi-trash" style={{ fontSize: '1rem' }}></i>
                Delete Album
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Modal */}
      {notificationModal.show && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setNotificationModal({ ...notificationModal, show: false })}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '1rem',
              padding: '1.5rem',
              width: '400px',
              maxWidth: '90%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Icon */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: notificationModal.type === 'success' ? '#DCFCE7' :
                                 notificationModal.type === 'error' ? '#FEE2E2' :
                                 notificationModal.type === 'warning' ? '#FEF3C7' : '#DBEAFE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {notificationModal.type === 'success' && (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                )}
                {notificationModal.type === 'error' && (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                )}
                {notificationModal.type === 'warning' && (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2.5">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                )}
                {notificationModal.type === 'info' && (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                )}
              </div>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: colors.textPrimary, margin: 0, marginBottom: '0.5rem', textAlign: 'center' }}>
              {notificationModal.title}
            </h3>
            <p style={{ fontSize: '0.9rem', color: colors.textSecondary, margin: 0, marginBottom: '1.25rem', textAlign: 'center', lineHeight: '1.5' }}>
              {notificationModal.message}
            </p>
            <button
              onClick={() => setNotificationModal({ ...notificationModal, show: false })}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '2px solid #062a63',
                backgroundColor: '#083A85',
                color: 'white',
                fontSize: '0.95rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmationModal.show && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setConfirmationModal({ ...confirmationModal, show: false })}
        >
          <div
            style={{
              backgroundColor: colors.bgCard,
              borderRadius: '1rem',
              padding: '1.5rem',
              width: '420px',
              maxWidth: '90%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning Icon */}
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              </div>
            </div>

            <h3 style={{ fontSize: '1.15rem', fontWeight: '600', color: colors.textPrimary, margin: 0, marginBottom: '0.5rem', textAlign: 'center' }}>
              {confirmationModal.title}
            </h3>
            <p style={{ fontSize: '0.9rem', color: colors.textSecondary, margin: 0, marginBottom: '1.5rem', textAlign: 'center', lineHeight: '1.5' }}>
              {confirmationModal.message}
            </p>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setConfirmationModal({ ...confirmationModal, show: false })}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: `2px solid ${colors.borderPrimary}`,
                  backgroundColor: colors.bgCard,
                  color: colors.textPrimary,
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmationModal.onConfirm}
                style={{
                  flex: 1,
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #DC2626',
                  backgroundColor: '#DC2626',
                  color: 'white',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Gallery;
