import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { IMAGE_LIBRARY } from "@/assets/images";
import { cn } from "@/utils/cn";
import { fileToDataUrl } from "@/utils/helpers";

interface ImageManagerProps {
  images: string[];
  onChange: (images: string[]) => void;
  error?: string;
}

const MAX_IMAGES = 12;
const iconBtn =
  "flex size-8 items-center justify-center rounded-full bg-ivory/95 text-brown shadow-soft transition-colors hover:bg-gold-deep hover:text-ivory disabled:pointer-events-none disabled:opacity-40";

/** Image principale + galerie : ajout, suppression et réorganisation (boutons ou glisser-déposer). */
export function ImageManager({ images, onChange, error }: ImageManagerProps) {
  const [open, setOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const tooMany = () =>
    toast({ title: "Maximum 12 images", description: "Un produit ne peut contenir que 12 photographies.", icon: "error" });

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const remove = (index: number) => onChange(images.filter((_, i) => i !== index));

  // Le backend n'accepte que des URL absolues http(s) ou des data-URL.
  const toggleLibrary = (absolute: string, relative: string) => {
    if (images.includes(absolute) || images.includes(relative)) {
      onChange(images.filter((src) => src !== absolute && src !== relative));
      return;
    }
    if (images.length >= MAX_IMAGES) return tooMany();
    onChange([...images, absolute]);
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) return tooMany();
    const accepted = [...files].slice(0, remaining);
    setUploading(true);
    try {
      const urls = await Promise.all(accepted.map((f) => fileToDataUrl(f, 900, 40)));
      onChange([...images, ...urls]);
      toast({
        title: `${urls.length} image(s) ajoutée(s)`,
        ...(files.length > accepted.length ? { description: "Maximum 12 images — les autres ont été ignorées." } : {}),
      });
    } catch (error) {
      toast({
        title: "Import impossible",
        description: error instanceof Error ? error.message : "Le fichier n'est pas une image valide.",
        icon: "error",
      });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const addUrl = () => {
    const value = url.trim();
    // En production, une URL http:// serait bloquée par la politique de
    // contenu mixte du navigateur : on la refuse avant l'enregistrement.
    if (import.meta.env.PROD && !/^https:\/\/.+/i.test(value)) {
      return toast({
        title: "Adresse invalide",
        description: "Seules les adresses en https:// sont acceptées (contenu mixte bloqué).",
        icon: "error",
      });
    }
    // En dev, autoriser http://localhost et http://127.0.0.1 pour les images locales.
    const isLocalDev = import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(value);
    if (!isLocalDev && !/^https?:\/\/.+/i.test(value)) {
      return toast({ title: "Adresse invalide", description: "Saisissez une URL commençant par https:// (ou http://localhost en dev)", icon: "error" });
    }
    if (images.length >= MAX_IMAGES) return tooMany();
    onChange([...images, value]);
    setUrl("");
  };

  return (
    <div>
      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed bg-champagne/40 px-6 py-14 text-center transition-colors hover:bg-champagne/70",
            error ? "border-brown" : "border-gold",
          )}
        >
          <span className="flex size-14 items-center justify-center rounded-full bg-ivory text-gold-deep"><Icon name="add_photo_alternate" className="text-[28px]" /></span>
          <span className="text-sm font-bold">Ajouter des photographies</span>
          <span className="text-xs text-brown/60">Bibliothèque, import ou lien</span>
        </button>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {images.map((src, i) => (
            <li
              key={`${src.slice(0, 40)}-${i}`}
              draggable
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => {
                e.preventDefault();
                setOverIndex(i);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDrop={() => {
                if (dragIndex !== null) move(dragIndex, i);
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={cn(
                "group relative aspect-square cursor-grab overflow-hidden rounded-3xl bg-champagne ring-offset-2 ring-offset-ivory transition-all",
                i === 0 && "col-span-2 row-span-2 sm:col-span-2 sm:row-span-2",
                overIndex === i && dragIndex !== i ? "ring-2 ring-gold-deep" : "ring-1 ring-gold/30",
                dragIndex === i && "opacity-40",
              )}
            >
              <img src={src} alt={i === 0 ? "Image principale" : `Image ${i + 1}`} className="size-full object-cover" draggable={false} />
              {i === 0 && (
                <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-gold-deep px-3 py-1 text-[11px] font-bold text-ivory">
                  <Icon name="star" filled className="text-[14px]" /> Principale
                </span>
              )}
              <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button type="button" className={iconBtn} onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Déplacer l'image ${i + 1} d'un rang vers la gauche`}>
                    <Icon name="chevron_left" className="text-[18px]" />
                  </button>
                  <button type="button" className={iconBtn} onClick={() => move(i, i + 1)} disabled={i === images.length - 1} aria-label={`Déplacer l'image ${i + 1} d'un rang vers la droite`}>
                    <Icon name="chevron_right" className="text-[18px]" />
                  </button>
                </div>
                <div className="flex gap-1">
                  {i !== 0 && (
                    <button type="button" className={iconBtn} onClick={() => move(i, 0)} aria-label="Définir comme image principale">
                      <Icon name="star" className="text-[18px]" />
                    </button>
                  )}
                  <button type="button" className={iconBtn} onClick={() => remove(i)} aria-label="Supprimer l'image">
                    <Icon name="delete" className="text-[18px]" />
                  </button>
                </div>
              </div>
            </li>
          ))}
          {images.length < MAX_IMAGES && (
            <li className="aspect-square">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex size-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gold bg-champagne/40 text-gold-deep transition-colors hover:bg-champagne/80"
              >
                <Icon name="add_photo_alternate" className="text-[30px]" />
                <span className="text-xs font-bold">Ajouter</span>
              </button>
            </li>
          )}
        </ul>
      )}
      {error && <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs font-semibold"><Icon name="error" filled className="text-[16px] text-gold-deep" />{error}</p>}
      {images.length >= MAX_IMAGES && (
        <p role="status" className="mt-3 text-xs font-semibold text-gold-deep">Maximum de 12 images atteint. Supprimez une image pour en ajouter une autre.</p>
      )}
      {images.length > 1 && <p className="mt-3 text-xs text-brown/55">Glissez-déposez les images ou utilisez les flèches pour les réorganiser. La première est l'image principale.</p>}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        tone="admin"
        size="lg"
        title="Ajouter des images"
        description="Sélectionnez dans la bibliothèque, importez un fichier ou collez un lien. 12 images maximum."
        footer={<Button shape="pill" onClick={() => setOpen(false)}>Terminer ({images.length})</Button>}
      >
        <div className="space-y-7">
          <div>
            <p className="mb-3 text-sm font-bold">Bibliothèque de la maison</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {IMAGE_LIBRARY.map((img) => {
                const src = new URL(img.url, window.location.origin).href;
                const selected = images.includes(src) || images.includes(img.url);
                return (
                  <li key={img.url}>
                    <button
                      type="button"
                      onClick={() => toggleLibrary(src, img.url)}
                      aria-pressed={selected}
                      className={cn("relative block aspect-square w-full overflow-hidden rounded-2xl bg-champagne ring-offset-2 ring-offset-ivory transition-all", selected ? "ring-2 ring-gold-deep" : "ring-1 ring-gold/30 hover:ring-gold-deep")}
                    >
                      <img src={img.url} alt={img.label} loading="lazy" className="size-full object-cover" />
                      {selected && (
                        <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-gold-deep text-ivory"><Icon name="check" className="text-[16px]" /></span>
                      )}
                    </button>
                    <p className="mt-1.5 truncate text-[11px] text-brown/60">{img.label}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-bold">Importer depuis l'appareil</p>
              <input ref={fileRef} type="file" accept="image/*" multiple className="sr-only" id="image-upload" onChange={(e) => upload(e.target.files)} />
              <Button variant="secondary" shape="pill" icon="upload" loading={uploading} onClick={() => fileRef.current?.click()}>Choisir des fichiers</Button>
            </div>
            <div>
              <label htmlFor="image-url" className="mb-3 block text-sm font-bold">Ajouter par lien</label>
              <div className="flex gap-2">
                <input
                  id="image-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addUrl())}
                  placeholder="https://…"
                  className="min-w-0 flex-1 rounded-full border border-gold/55 bg-ivory px-4 py-2.5 text-[16px] outline-none focus:border-gold-deep lg:text-sm"
                />
                <Button variant="soft" shape="pill" size="sm" onClick={addUrl}>Ajouter</Button>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
