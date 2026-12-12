import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteMedia, formatBytes, guessKind, listMedia, MEDIA_KIND_LABEL, renameMedia, replaceMedia, uploadMedia, type MediaAsset, type MediaKind } from '../lib/media';
import { deepReplaceString } from '../lib/id';
import { useEditor, type PickOptions } from './EditorContext';

const KINDS = Object.keys(MEDIA_KIND_LABEL) as MediaKind[];

function acceptAttr(a?: PickOptions['accept'], kind?: MediaKind) {
  if (a === 'audio' || kind === 'audio') return '.m4a,.mp3,.wav,.aac,audio/*';
  if (a === 'font' || kind === 'font') return '.ttf,.otf,.woff,.woff2';
  if (a === 'image') return 'image/*';
  return 'image/*,.m4a,.mp3,.wav,.aac,audio/*,.ttf,.otf,.woff,.woff2';
}

function isUsable(a: MediaAsset, accept?: PickOptions['accept']) {
  if (!accept || accept === 'any') return true;
  if (accept === 'image') return (a.mime || '').startsWith('image/') || /\.(webp|png|jpe?g|gif|svg|avif)$/i.test(a.path);
  if (accept === 'audio') return a.kind === 'audio';
  if (accept === 'font') return a.kind === 'font';
  return true;
}

export function MediaLibrary({
  picker,
  onPick,
  onClose,
}: {
  picker?: PickOptions | null;
  onPick?: (assets: MediaAsset[]) => void;
  onClose?: () => void;
}) {
  const { wedding, update, toast } = useEditor();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [kind, setKind] = useState<MediaKind | 'all'>(picker?.kind && picker.kind !== 'photo' ? picker.kind : 'all');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [uploadKind, setUploadKind] = useState<MediaKind>(picker?.kind || 'photo');
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<MediaAsset | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listMedia(wedding.id));
    } catch (e) {
      toast('Không tải được thư viện: ' + (e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [wedding.id, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const arr = Array.from(files);
    const uploaded: MediaAsset[] = [];
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      setBusy(`Đang tải ${i + 1}/${arr.length}: ${f.name}`);
      try {
        const k = guessKind(f) === 'photo' ? uploadKind : guessKind(f);
        if (f.size > 25 * 1024 * 1024) throw new Error('File lớn hơn 25MB');
        uploaded.push(await uploadMedia(wedding.id, f, k));
      } catch (e) {
        toast(`Lỗi tải "${f.name}": ${(e as Error).message}`, 'error');
      }
    }
    setBusy(null);
    if (uploaded.length) {
      setItems((it) => [...uploaded, ...it]);
      toast(`Đã tải lên ${uploaded.length} file`);
      if (picker) {
        const usable = uploaded.filter((a) => isUsable(a, picker.accept));
        if (usable.length) {
          if (picker.multiple) setSelected((s) => [...s, ...usable.map((u) => u.id)]);
          else onPick?.([usable[0]]);
        }
      }
    }
  };

  const onReplace = async (files: FileList | null) => {
    const target = replaceTarget.current;
    if (!files?.[0] || !target) return;
    setBusy('Đang thay thế…');
    try {
      const { oldUrl, asset } = await replaceMedia(target, files[0]);
      update((c) => Object.assign(c, deepReplaceString(c, oldUrl, asset.url)), 'replace-media');
      setItems((it) => [asset, ...it.filter((x) => x.id !== target.id)]);
      toast('Đã thay thế file và cập nhật mọi nơi đang dùng');
    } catch (e) {
      toast('Thay thế thất bại: ' + (e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const shown = items.filter((a) => (kind === 'all' || a.kind === kind) && isUsable(a, picker?.accept));

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 p-3">
        <h3 className="mr-auto text-[15px] font-semibold text-stone-700">{picker ? 'Chọn từ thư viện' : 'Thư viện Media'}</h3>
        <select className="ed-input !w-auto" value={uploadKind} onChange={(e) => setUploadKind(e.target.value as MediaKind)} title="Loại file khi tải lên">
          {KINDS.map((k) => (
            <option key={k} value={k}>
              Tải lên vào: {MEDIA_KIND_LABEL[k]}
            </option>
          ))}
        </select>
        <button className="ed-btn ed-btn-primary" onClick={() => fileRef.current?.click()} disabled={!!busy}>
          ＋ Tải lên
        </button>
        <input ref={fileRef} type="file" multiple accept={acceptAttr(picker?.accept, uploadKind)} className="hidden" onChange={(e) => { void onFiles(e.target.files); e.target.value = ''; }} />
        <input ref={replaceRef} type="file" className="hidden" onChange={(e) => { void onReplace(e.target.files); e.target.value = ''; }} />
        {onClose && (
          <button className="ed-btn" onClick={onClose}>
            Đóng
          </button>
        )}
      </div>
      <div className="flex gap-1 overflow-x-auto border-b border-stone-100 px-3 py-2">
        {(['all', ...KINDS] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`shrink-0 rounded-full px-3 py-1 text-[12px] ${kind === k ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600'}`}>
            {k === 'all' ? 'Tất cả' : MEDIA_KIND_LABEL[k]}
          </button>
        ))}
      </div>
      {busy && <div className="bg-amber-50 px-3 py-2 text-[12px] text-amber-700">{busy}</div>}
      <div
        className="ed-scroll flex-1 overflow-y-auto p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void onFiles(e.dataTransfer.files);
        }}
      >
        {loading ? (
          <p className="p-6 text-center text-sm text-stone-400">Đang tải…</p>
        ) : !shown.length ? (
          <div className="rounded-2xl border-2 border-dashed border-stone-200 p-10 text-center text-sm text-stone-400">
            Chưa có file. Kéo thả file vào đây hoặc bấm “Tải lên”. Ảnh được tự động tối ưu (WebP, tối đa 2400px).
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((a) => {
              const isSel = selected.includes(a.id);
              const isImg = (a.mime || '').startsWith('image/');
              return (
                <div key={a.id} className={`group overflow-hidden rounded-xl border bg-white ${isSel ? 'border-rose-400 ring-2 ring-rose-200' : 'border-stone-200'}`}>
                  <button
                    type="button"
                    className="relative block aspect-square w-full bg-stone-50"
                    onClick={() => {
                      if (!picker) return window.open(a.url, '_blank');
                      if (picker.multiple) setSelected((s) => (s.includes(a.id) ? s.filter((x) => x !== a.id) : [...s, a.id]));
                      else onPick?.([a]);
                    }}
                  >
                    {isImg ? (
                      <img src={a.url} alt={a.name} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full flex-col items-center justify-center gap-1 text-stone-400">
                        <span className="text-2xl">{a.kind === 'audio' ? '♫' : a.kind === 'font' ? 'Aa' : '📄'}</span>
                        <span className="px-2 text-[10px] uppercase">{a.path.split('.').pop()}</span>
                      </span>
                    )}
                    {isSel && <span className="absolute right-1.5 top-1.5 rounded-full bg-rose-500 px-1.5 text-[11px] text-white">✓</span>}
                  </button>
                  <div className="p-2">
                    <input
                      className="w-full truncate bg-transparent text-[12px] text-stone-700 outline-none focus:bg-stone-50"
                      defaultValue={a.name}
                      onBlur={async (e) => {
                        const v = e.target.value.trim();
                        if (v && v !== a.name) {
                          await renameMedia(a.id, v).catch((err) => toast(err.message, 'error'));
                          setItems((it) => it.map((x) => (x.id === a.id ? { ...x, name: v } : x)));
                        }
                      }}
                      aria-label="Tên file"
                    />
                    <div className="mt-0.5 flex items-center justify-between text-[10px] text-stone-400">
                      <span>
                        {MEDIA_KIND_LABEL[a.kind]} · {formatBytes(a.size_bytes)}
                        {a.width ? ` · ${a.width}×${a.height}` : ''}
                      </span>
                    </div>
                    {a.kind === 'audio' && <audio controls preload="none" src={a.url} className="mt-1 h-8 w-full" />}
                    <div className="mt-1.5 flex gap-1">
                      <button
                        className="ed-btn flex-1 !px-1 !py-1 !text-[11px]"
                        onClick={() => {
                          replaceTarget.current = a;
                          replaceRef.current?.setAttribute('accept', acceptAttr(undefined, a.kind));
                          replaceRef.current?.click();
                        }}
                      >
                        Thay thế
                      </button>
                      <button
                        className="ed-btn ed-btn-danger !px-2 !py-1 !text-[11px]"
                        onClick={async () => {
                          if (!confirm(`Xóa "${a.name}"? Những nơi đang dùng file này sẽ không còn hiển thị.`)) return;
                          try {
                            await deleteMedia(a);
                            setItems((it) => it.filter((x) => x.id !== a.id));
                          } catch (e) {
                            toast((e as Error).message, 'error');
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {picker?.multiple && (
        <div className="flex items-center justify-end gap-2 border-t border-stone-100 p-3">
          <span className="mr-auto text-[12px] text-stone-500">Đã chọn {selected.length}</span>
          <button className="ed-btn" onClick={() => setSelected([])}>
            Bỏ chọn
          </button>
          <button className="ed-btn ed-btn-primary" disabled={!selected.length} onClick={() => onPick?.(items.filter((i) => selected.includes(i.id)))}>
            Dùng {selected.length} file
          </button>
        </div>
      )}
    </div>
  );
}
