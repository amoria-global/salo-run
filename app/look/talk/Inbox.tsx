'use client';
/**
 * Messages. People on the left, the conversation on the right; on a phone one after the other. Sending, retrying, changing, removing, the
 * check of the text and album sharing are those of usePhotographerInbox and useClientInbox.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { emojiCategories } from '@/app/components/chat/chatData';
import { AlbumShareCard, ShareAlbumButton } from '@/app/components/chat/ChatAlbumShare';
import { lastMessagePreview, partnerProfileHref } from '@/app/components/chat/chatShared';
import { fmtDayDivider, fmtLastSeen, fmtListTime, fmtTime, parseServerDate } from '@/app/components/glass/format';
import type { InboxController } from '@/app/components/glass/pages/GlassInbox';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import { Choice, Dots, Find, Sure } from '../kit';
import { Missing, Pen, Shape, Sign, named } from '../parts';
import type { Role } from '../rooms';
import { useTalkWords } from './words';
import './talk.css';

type Conv = InboxController['conversations'][number]; type Msg = Conv['messages'][number];
const PHOTOS: Record<Role, string> = { photographer: '/user/photographer/events', client: '/user/client/gallery', 'event-coordinator': '/user/event-coordinator/gallery' };

export const Face = ({ name, src, size = 48 }: { name: string; src?: string | null; size?: number }) => <span className="face" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{(name.trim()[0] ?? '?').toUpperCase()}
  {/* eslint-disable-next-line @next/next/no-img-element */}
  {src && <img key={src} src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />}</span>;

function Bubble({ m, own, ctl: c, remove }: { m: Msg; own: boolean; ctl: InboxController; remove: () => void }) {
  const w = useTalkWords(), i = w.inbox, { language } = useLanguage(), time = fmtTime(m.createdAt, language);
  if (m.type === 'removed') return <li data-own={own || undefined}><p className="bub" data-gone="">{i.removed}</p><time>{time}</time></li>;
  if (m.type === 'album_share') return <li data-own={own || undefined}><div data-translate="">{(m.albumShare?.albumIds ?? []).map((id) => <AlbumShareCard key={id} albumId={id} isOwn={own} />)}</div>{m.albumShare?.note && <p className="bub">{m.albumShare.note}</p>}<time>{time}</time></li>;
  if (c.editingMessageId === m.id) return (
    <li data-own="" data-edit=""><form className="kt-field" onSubmit={(e) => { e.preventDefault(); void c.saveEditedMessage(); }}><textarea aria-label={i.edit} rows={3} autoFocus value={c.editMessageContent} onChange={(e) => c.setEditMessageContent(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void c.saveEditedMessage(); } if (e.key === 'Escape') c.cancelEdit(); }} />
      <span className="ln-acts"><button type="button" className="ln-btn ln-btn-2 ln-btn-line" onClick={c.cancelEdit}>{w.cancel}</button><button type="submit" className="ln-btn ln-btn-2 ln-btn-navy">{w.save}</button></span></form></li>
  );
  return (
    <li data-own={own || undefined} data-failed={m.status === 'failed' || undefined}><p className="bub">{m.content}</p>
      {own && !String(m.id).startsWith('temp-') && <Dots label={i.deeds} deeds={[{ word: i.edit, go: () => c.handleEditMessage(m.id, m.content) }, { word: i.gone, bad: true, go: remove }]} />}
      {m.status === 'failed' ? <button type="button" className="ln-text" onClick={() => void c.retryMessage(m.id)}>{i.failed}</button> : <time>{time}{own && `, ${m.status === 'sending' ? i.sending : m.isRead ? i.read : i.sent}`}</time>}</li>
  );
}

function Thread({ ctl: c, conv, role }: { ctl: InboxController; conv: Conv; role: Role }) {
  const { emojiPickerRef } = c, w = useTalkWords(), i = w.inbox, { t, language } = useLanguage(), other = c.getOtherParticipant(conv), name = named(other?.name) || i.somebody, field = useRef<HTMLTextAreaElement>(null), log = useRef<HTMLDivElement>(null), [remove, setRemove] = useState<string | null>(null);
  const loaded = c.loadedThreads.includes(conv.id) || conv.messages.length > 0, profile = other && partnerProfileHref(other), can = !!c.messageInput.trim() && !c.isSending;
  const days = useMemo(() => {
    const at = (m: Msg) => parseServerDate(m.createdAt), out: { key: string; name: string; list: Msg[] }[] = [];
    for (const m of [...conv.messages].sort((a, b) => (at(a)?.getTime() ?? 0) - (at(b)?.getTime() ?? 0))) { const d = at(m), key = d ? d.toDateString() : ''; if (out.at(-1)?.key !== key) out.push({ key, name: d ? fmtDayDivider(d, t, language) : '', list: [] }); out.at(-1)!.list.push(m); }
    return out;
  }, [conv.messages, t, language]);
  // The newest is always in sight; only the conversation moves, never the page around it.
  useEffect(() => { const e = log.current; if (e) e.scrollTop = e.scrollHeight; }, [conv.id, conv.messages.length, loaded]);
  useEffect(() => { const e = field.current; if (e) { e.style.height = 'auto'; e.style.height = `${Math.min(e.scrollHeight, 150)}px`; } }, [c.messageInput]);
  const here = other?.isOnline ? i.online : other?.lastSeen ? fmtLastSeen(other.lastSeen, t, language) : '';
  return (
    <section className="ib-talk" aria-label={i.with(name)}>
      <header><button type="button" className="kt-round ib-back" aria-label={i.back} onClick={() => c.setSelectedConversation(null)}><Sign name="left" /></button><Face name={name} src={other?.image} size={44} /><div><h2>{name}</h2>{here && <p>{here}</p>}</div>
        <Dots label={i.more(name)} deeds={[!!profile && { word: i.profile, go: () => window.open(profile, '_blank', 'noopener') }, { word: i.refresh, go: () => void c.loadMessages(conv.id) }, { word: i.photos, href: PHOTOS[role] }]} /></header>
      <div ref={log} className="ib-log" tabIndex={0} role="log" aria-label={i.with(name)}>
        {!loaded ? <div role="status" className="ib-wait"><Shape h={46} w="52%" r={16} /><Shape h={46} w="40%" r={16} /><Shape h={70} w="60%" r={16} /></div>
          : !conv.messages.length ? <div className="ib-none"><h3><Pen text={i.hello} brand={false} /></h3><p>{i.helloLine(name)}</p></div>
            : days.map((d) => <div key={d.key}>{d.name && <h3 className="ib-day">{d.name}</h3>}<ul>{d.list.map((m) => <Bubble key={m.id} m={m} own={m.senderId === c.currentUserId} ctl={c} remove={() => setRemove(m.id)} />)}</ul></div>)}
      </div>
      {([[c.chatError, c.setChatError], [c.contentWarning, c.setContentWarning]] as const).map(([say, set], n) => say && <p key={n} className="wrong" role="alert">{t(say)} <button type="button" className="ln-text" onClick={() => set(null)}>{i.dismiss}</button></p>)}
      <form className="ib-write" onSubmit={(e) => { e.preventDefault(); if (can) void c.sendMessage(); }}>
        {role === 'photographer' && c.canShareAlbums && other && <span data-translate=""><ShareAlbumButton partnerId={other.id} partnerName={other.name} onSent={() => { void c.loadMessages(other.id); void c.fetchConversations(); }} /></span>}
        <div ref={emojiPickerRef} className="ib-field"><button type="button" className="kt-round" aria-label={i.emoji} aria-expanded={c.showEmojiPicker} onClick={() => c.setShowEmojiPicker(!c.showEmojiPicker)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M8 14.2a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01" /></svg></button>
          <textarea ref={field} rows={1} value={c.messageInput} aria-label={i.type} placeholder={i.type} onChange={(e) => { c.setMessageInput(e.target.value); if (c.contentWarning) c.setContentWarning(null); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (can) void c.sendMessage(); } }} />
          {c.showEmojiPicker && <div className="ib-emoji" role="dialog" aria-label={i.emoji} onKeyDown={(e) => { if (e.key === 'Escape') { c.setShowEmojiPicker(false); field.current?.focus(); } }}><div className="ln-chips">{Object.keys(emojiCategories).map((k) => <button key={k} type="button" className="ln-chip" aria-pressed={c.activeEmojiCategory === k} onClick={() => c.setActiveEmojiCategory(k)}>{t(k)}</button>)}</div><div>{emojiCategories[c.activeEmojiCategory as keyof typeof emojiCategories].map((e, n) => <button key={n} type="button" onClick={() => { c.insertEmoji(e); field.current?.focus(); }}>{e}</button>)}</div></div>}</div>
        <button type="submit" className="ib-send" disabled={!can} aria-label={i.send}><Sign name="up" size={23} /></button>
      </form>
      {remove && <Sure bad title={i.sure} line={i.sureLine} yes={i.yes} onNo={() => setRemove(null)} onYes={() => { const id = remove; setRemove(null); void c.handleDeleteMessage(id); }} />}
    </section>
  );
}

export default function Inbox({ ctl, role }: { ctl: unknown; role: Role }) {
  const c = ctl as InboxController, w = useTalkWords(), i = w.inbox, { t, language } = useLanguage(), q = c.searchQuery.trim().toLowerCase(), who = (x: Conv) => named(c.getOtherParticipant(x)?.name) || i.somebody;
  const unread = c.conversations.filter((x) => x.unreadCount > 0).length, pinned = c.conversations.filter((x) => x.isPinned).length, conv = c.conversations.find((x) => x.id === c.selectedConversation) ?? null;
  const list = c.conversations.filter((x) => (!q || who(x).toLowerCase().includes(q)) && (c.activeFilter === 'unread' ? x.unreadCount > 0 : c.activeFilter === 'pinned' ? x.isPinned : true));
  const write = () => { c.setShowNewChatModal(true); c.setContactSearchQuery(''); void c.fetchContacts(); }, people = c.contacts.filter((x) => x.name.toLowerCase().includes(c.contactSearchQuery.trim().toLowerCase()));
  const some = c.conversations.length > 0;
  return (
    <main className="ln kt ib" data-open={!!conv || undefined} data-no-translate=""><div className="ln-in">
      <section className="ib-list"><header><h1><Pen text={i.title} /></h1><button type="button" className="ln-btn ln-btn-2 ln-btn-pink" onClick={write}>{i.new}</button></header>
        {c.conversations.length > 6 && <Find value={c.searchQuery} onChange={c.setSearchQuery} label={i.find} />}
        {some && (unread > 0 || pinned > 0 || c.activeFilter !== 'all') && <Choice value={c.activeFilter} onChange={c.setActiveFilter} label={i.which} options={[['all', i.all], ['unread', i.unread, unread || undefined], ...((pinned > 0 ? [['pinned', i.pinned, pinned]] : []) as ['pinned', string, number][])]} />}
        {!c.conversationsLoaded ? <div role="status" className="ib-wait"><Shape h={62} /><Shape h={62} /><Shape h={62} /></div> : c.conversationsError && !some ? <Missing say={i.missing} again={w.again} onAgain={() => void c.fetchConversations()} />
          : !some ? <div className="ib-none"><h2><Pen text={i.none} brand={false} /></h2><p>{i.noneLine}</p></div>
            : !list.length ? <p className="hm-quiet">{q ? i.noMatch : c.activeFilter === 'pinned' ? i.noPinned : i.noUnread}</p>
              : <ul>{list.map((x) => { const last = lastMessagePreview(x.lastMessage), mine = x.lastMessage?.senderId === c.currentUserId; return (
                <li key={x.id}><button type="button" aria-current={conv?.id === x.id || undefined} data-new={x.unreadCount > 0 || undefined} onClick={() => c.handleSelectConversation(x.id)}><Face name={who(x)} src={c.getOtherParticipant(x)?.image} /><b>{who(x)}</b><time>{fmtListTime(x.lastMessage?.createdAt, t, language)}</time><span>{last ? (mine ? i.you(t(last)) : t(last)) : i.empty}</span>{x.unreadCount > 0 && <em aria-label={i.waiting(x.unreadCount)}>{x.unreadCount > 99 ? '99+' : x.unreadCount}</em>}</button></li>); })}</ul>}
      </section>
      {conv ? <Thread key={conv.id} ctl={c} conv={conv} role={role} /> : some && <section className="ib-talk ib-pick"><div className="ib-none"><h2><Pen text={i.pick} brand={false} /></h2></div></section>}
      {c.showNewChatModal && <Dialog labelledBy="ib-who" onClose={() => c.setShowNewChatModal(false)} closeLabel={w.close}><h2 id="ib-who"><Pen text={i.who} brand={false} /></h2>
        {c.isLoadingContacts ? <div role="status" className="ib-wait"><Shape h={56} /><Shape h={56} /></div> : !c.contacts.length ? <p>{i.noOne}</p> : <><div style={{ marginTop: 14 }}><Find value={c.contactSearchQuery} onChange={c.setContactSearchQuery} label={i.findWho} /></div>{!people.length ? <p className="hm-quiet">{i.noMatch}</p> : <ul className="ib-people">{people.map((x) => <li key={x.id}><button type="button" onClick={() => c.startConversation(x)}><Face name={x.name} src={x.image} size={44} /><b>{named(x.name)}</b>{x.speciality && <span>{t(x.speciality)}</span>}</button></li>)}</ul>}</>}</Dialog>}
    </div></main>
  );
}
