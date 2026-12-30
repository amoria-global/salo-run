// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: vi.fn() }));
vi.mock('@/app/components/LocationRulesField', () => ({ default: () => null }));
vi.mock('@/lib/platformConfig', () => ({ getPlatformConfig: () => ({ streaming: { groupSize: 5 }, photographer: { albumEditWindowDays: 7 } }) }));
vi.mock('@/app/components/eventPriceValidation', () => ({ eventPriceError: (p: string) => (Number(p.replace(/\D/g, '')) === 7 ? 'The price is too low.' : null) }));

import { ChangeAlbum, NewAlbum } from './AlbumForm';
import EventForm, { after, lasts } from './EventForm';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
const show = (x: React.ReactNode) => { root = createRoot(document.body.appendChild(document.createElement('div'))); act(() => root!.render(x)); };
const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const button = (t: string) => all('button').find((b) => b.textContent === t || b.getAttribute('aria-label') === t) as HTMLButtonElement | undefined;
const press = async (t: string) => { await act(async () => { button(t)!.click(); await Promise.resolve(); }); };
const card = (t: string) => act(() => { all('label').find((l) => l.textContent!.startsWith(t))!.querySelector('input')!.click(); });
const text = () => document.body.textContent!;
beforeEach(() => { URL.createObjectURL = () => `blob:${Math.random()}`; URL.revokeObjectURL = () => {}; });
afterEach(() => { act(() => root?.unmount()); root = undefined; document.body.innerHTML = ''; vi.clearAllMocks(); });

/** Names as the two hooks give them, held like a real form holds them. */
const FIELDS = { BannerImagePreview: '', Title: '', Category: '', Date: '', Time: '', EndTime: '', Attendance: null, VenueName: '', City: '', Address: '', Country: '', MaxGuests: '', Organizer: '', Description: '', Tags: [], WishInvites: null, Price: '', PriceCurrency: 'RWF', GroupDiscount: '', PhotographerId: '' };
const save = vi.fn(async () => {}), create = vi.fn(async () => {}), shut = vi.fn(), out = vi.fn();
function Host({ mode, role = 'client', start = {} }: { mode: 'create' | 'edit'; role?: 'client' | 'event-coordinator'; start?: Record<string, unknown> }) {
  const [v, set] = useState<Record<string, unknown>>({ ...FIELDS, ...start }), ctl: Record<string, unknown> = { eventCategories: [{ id: '1', name: 'Wedding' }], currencyOptions: [{ value: 'RWF' }, { value: 'USD' }], pastPhotographers: [{ id: 'p1', name: 'patrick nshuti' }], editEvent: {}, handleEditEvent: save, handleCreateEvent: create, setShowEditModal: shut, setEditEvent: out, resetCreateForm: out, setShowCreateModal: shut, setSubmitError: vi.fn(), geoCreate: {}, geoEdit: {} };
  for (const k of Object.keys(FIELDS)) for (const p of ['create', 'edit']) { ctl[p + k] = v[k]; ctl[`set${p === 'create' ? 'Create' : 'Edit'}${k}`] = (x: unknown) => set((o) => ({ ...o, [k]: x })); }
  return <EventForm ctl={ctl} role={role} mode={mode} />;
}
const DONE = { BannerImagePreview: 'data:x', Title: 'aline and eric', Category: 'Wedding', Date: '2027-02-06', Time: '16:00', EndTime: '22:00', Attendance: 'IN_PERSON', VenueName: 'Intare Arena', City: 'Kigali', WishInvites: true };

describe('the hours of a day', () => {
  it('ends after midnight without going wrong', () => { expect(after('20:00', 6)).toBe('02:00'); expect(lasts('20:00', '02:00')).toBe(6); expect(lasts('', '02:00')).toBeNull(); });
});

describe('making an event', () => {
  it('stays on a step until what it needs is there, and says what is missing in its place', async () => {
    show(<Host mode="create" />); await press('Next');
    for (const x of ['Choose a picture for the poster', 'Give your event a name', 'Choose what kind of event it is']) expect(text()).toContain(x);
    expect(text()).not.toContain('Press the day, then the hour');
  });
  it('writes the poster while it is filled in, and is created at the end only', async () => {
    show(<Host mode="create" start={DONE} />); const poster = document.querySelector('.mk-poster')!; expect(poster.textContent).toContain('Aline And Eric'); expect(poster.textContent).toContain('Intare Arena, Kigali'); expect(poster.textContent).toContain('16:00 - 22:00');
    for (const _ of [1, 2, 3, 4]) await press('Next');
    expect(create).not.toHaveBeenCalled(); await press('Create the event'); expect(create).toHaveBeenCalledOnce();
  });
  it('keeps the length of the day when it begins at another hour', async () => {
    show(<Host mode="create" start={DONE} />); await press('Next'); await press('18:00'); expect(document.querySelector('.mk-poster')!.textContent).toContain('18:00 - 00:00');
  });
  it('asks an organizer what it costs, says what the server would refuse, and shows what a group pays', async () => {
    show(<Host mode="create" role="event-coordinator" start={{ ...DONE, Price: '7', GroupDiscount: '10' }} />); for (const _ of [1, 2, 3, 4]) await press('Next'); expect(text()).toContain('The price is too low.');
    act(() => root?.unmount()); document.body.innerHTML = ''; show(<Host mode="create" role="event-coordinator" start={{ ...DONE, Price: '10,000', GroupDiscount: '10' }} />); for (const _ of [1, 2, 3, 4]) await press('Next'); expect(text()).toContain('5 people pay RWF 45,000 together.');
  });
});

describe('changing an event', () => {
  it('opens on any part and saves from any part', async () => { show(<Host mode="edit" start={DONE} />); await press('Guests'); expect(text()).toContain('May people send you wishes?'); await press('Save'); expect(save).toHaveBeenCalledOnce(); });
  it('goes to the part where something is missing instead of saving', async () => { show(<Host mode="edit" start={{ ...DONE, VenueName: 'online' }} />); await press('Save'); expect(save).not.toHaveBeenCalled(); expect(text()).toContain('Write a real place'); });
  it('does not throw away a change without asking, and leaves at once when nothing changed', async () => {
    show(<Host mode="edit" start={DONE} />); await press('Close'); expect(shut).toHaveBeenCalledWith(false); shut.mockClear();
    await press('Guests'); card('Not this time'); await press('Close'); expect(shut).not.toHaveBeenCalled(); expect(text()).toContain('Leave without saving?'); await press('Stay here'); expect(text()).not.toContain('Leave without saving?'); await press('Close'); await press('Leave'); expect(shut).toHaveBeenCalledWith(false);
  });
  it('lets somebody known take the photos', async () => { show(<Host mode="edit" start={DONE} />); await press('Photographer'); await act(async () => { all('button').find((b) => b.textContent!.startsWith('Somebody I worked with'))!.click(); }); await act(async () => { all('.mk-people button')[0].click(); }); expect(document.querySelector('.mk-who')!.textContent).toContain('Patrick Nshuti'); });
});

const photo = (n: string) => new File(['x'], n, { type: 'image/jpeg' });
const album = (more: Record<string, unknown> = {}) => ({
  sellPreset: false, isUploadingAlbum: false, uploadProgress: '', createAlbumEventId: '', selectedFiles: null, selectedCoverIndex: 0, albumTitle: '', albumDescription: '', albumCategory: '', currencies: [{ id: 'm1', code: 'RWF' }], paidAlbumPrice: '', paidAlbumCurrencyId: '', paidAlbumPriceMsg: null, freeAccessMode: 'PRIVATE', freeAlbumEmail: '', freeMaxDownloads: '', freeExtraPrice: '',
  standaloneDate: '', standaloneLocation: '', events: [{ id: 'e1', title: 'gusaba', bookingStatus: 'ACCEPTED', date: '2027-01-02' }, { id: 'e2', title: 'old one', status: 'completed', date: '2026-01-02' }], canCreateAlbumForEvent: (id: string) => id !== 'e2',
  ...Object.fromEntries(['setCreateAlbumMode', 'setStandaloneAlbumType', 'setPaidAlbumCurrencyId', 'setCreateAlbumEventId', 'setAlbumTitle', 'setAlbumDescription', 'setAlbumCategory', 'setSelectedFiles', 'setUploadedImagePreviews', 'setSelectedCoverIndex', 'handleCreateAlbum', 'setShowCreateAlbumModal', 'handleEventSelectForAlbum', 'handleFileSelect', 'setShowAlbumEditModal', 'handleSaveEdit', 'handleEditImageRemove', 'setEditCoverIndex', 'setEditTitle'].map((k) => [k, vi.fn()])), ...more,
}) as unknown as Parameters<typeof NewAlbum>[0]['ctl'];

describe('making an album', () => {
  it('asks first who it is for, and then only for what that needs', async () => {
    const c = album(); show(<NewAlbum ctl={c} />); card('People who buy them'); expect(c.setStandaloneAlbumType).toHaveBeenCalledWith('PAID'); expect(text()).toContain('Price'); card('Somebody else'); expect(c.setStandaloneAlbumType).toHaveBeenLastCalledWith('FREE'); expect(text()).toContain('Who sees it');
  });
  it('offers only events without an album, but always the one it was opened for', () => {
    show(<NewAlbum ctl={album()} />); card('An event you photographed'); expect(all('.mk-shoots li').map((x) => x.textContent)).toEqual([expect.stringContaining('Gusaba')]);
    act(() => root?.unmount()); document.body.innerHTML = ''; show(<NewAlbum ctl={album({ createAlbumEventId: 'e2', albumTitle: 'Old One Album' })} />); expect(text()).toContain('From Old One'); expect(text()).toContain('drop them here');
  });
  it('goes to what is missing before anything is sent', async () => {
    const c = album({ createAlbumEventId: 'e1', albumTitle: ' ', selectedFiles: [photo('a.jpg')] }); show(<NewAlbum ctl={c} />); await press('Next'); await press('Create the album'); expect(c.handleCreateAlbum).not.toHaveBeenCalled(); expect(text()).toContain('Give the album a name');
  });
  it('says which photo is on its way', () => { show(<NewAlbum ctl={album({ createAlbumEventId: 'e1', selectedFiles: [photo('a.jpg'), photo('b.jpg')], isUploadingAlbum: true, uploadProgress: 'Uploading 2 of 2...' })} />); expect(text()).toContain('Photo 2 of 2 is on its way'); });
});

describe('changing an album', () => {
  const c = () => album({ selectedAlbum: { id: 'a', eventTitle: '' }, editTitle: 'A day', editDescription: '', editCategory: '', editImages: ['/1.jpg', '/2.jpg'], editCoverIndex: 0 });
  it('asks before a photo is deleted, because it is gone at once', async () => { const x = c(); show(<ChangeAlbum ctl={x} />); await press('Take photo 2 away'); expect(x.handleEditImageRemove).not.toHaveBeenCalled(); expect(text()).toContain('This cannot be undone.'); await press('Take it out'); expect(x.handleEditImageRemove).toHaveBeenCalledWith(1); });
  it('takes the pressed photo as the cover', async () => { const x = c(); show(<ChangeAlbum ctl={x} />); await press('Make photo 2 the cover'); expect(x.setEditCoverIndex).toHaveBeenCalledWith(1); });
});
