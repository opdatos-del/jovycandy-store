type NewStickerProps = {
  label: string
  className?: string
}

/**
 * Sello oficial de novedad reutilizando `public/nuevo.webp`.
 * La imagen original trae margen transparente; el marco lo recorta sin
 * modificar el archivo y mantiene el texto accesible mediante `alt`.
 */
export function NewSticker({ label, className }: NewStickerProps) {
  return (
    <span className={className}>
      <span
        style={{
          display: "block",
          position: "relative",
          width: "100%",
          aspectRatio: "1420 / 973",
          overflow: "hidden",
          lineHeight: 0,
        }}
      >
        <img
          src="/nuevo.webp"
          alt={label}
          width={120}
          height={82}
          loading="lazy"
          decoding="async"
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: "117.4%",
            maxWidth: "none",
            height: "auto",
            padding: 0,
            border: 0,
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
          }}
        />
      </span>
    </span>
  )
}
