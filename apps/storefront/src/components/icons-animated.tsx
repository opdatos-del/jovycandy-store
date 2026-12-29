"use client"

import type { ComponentType, HTMLAttributes } from "react"

import { ArrowLeftIcon as AnimatedArrowLeftIcon } from "@animateicons/react/lucide/arrow-left-icon"
import { ArrowRightIcon as AnimatedArrowRightIcon } from "@animateicons/react/lucide/arrow-right-icon"
import { BellIcon as AnimatedBellIcon } from "@animateicons/react/lucide/bell-icon"
import { BookmarkIcon as AnimatedBookmarkIcon } from "@animateicons/react/lucide/bookmark-icon"
import { CheckIcon as AnimatedCheckIcon } from "@animateicons/react/lucide/check-icon"
import { HeartIcon as AnimatedHeartIcon } from "@animateicons/react/lucide/heart-icon"
import { LogOutIcon as AnimatedLogOutIcon } from "@animateicons/react/lucide/log-out-icon"
import { MenuIcon as AnimatedMenuIcon } from "@animateicons/react/lucide/menu-icon"
import { PackageIcon as AnimatedPackageIcon } from "@animateicons/react/lucide/package-icon"
import { PencilIcon as AnimatedPencilIcon } from "@animateicons/react/lucide/pencil-icon"
import { PlusIcon as AnimatedPlusIcon } from "@animateicons/react/lucide/plus-icon"
import { ShoppingCartIcon as AnimatedShoppingCartIcon } from "@animateicons/react/lucide/shopping-cart-icon"
import { TrashIcon as AnimatedTrashIcon } from "@animateicons/react/lucide/trash-icon"
import { UserIcon as AnimatedUserIcon } from "@animateicons/react/lucide/user-icon"
import { XIcon as AnimatedXIcon } from "@animateicons/react/lucide/x-icon"

/**
 * Iconos de interacción con animación al pasar el cursor.
 * El tamaño y layout se heredan del contenedor (clases `h-* w-*` o CSS existente);
 * `jovy-icon > svg` escala el SVG interno al tamaño del contenedor.
 */
export type AnimatedIconProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  | "color"
  | "onDrag"
  | "onDragStart"
  | "onDragEnd"
  | "onAnimationStart"
  | "onAnimationEnd"
  | "onAnimationIteration"
> & {
  size?: number
  color?: string
  duration?: number
  isAnimated?: boolean
}

type LibraryIcon = ComponentType<AnimatedIconProps>

// Medusa (React 18) y el storefront (React 19) conviven en el monorepo y pnpm
// puede resolver los tipos de React de @animateicons/react contra la copia 18
// en CI. El contrato de props es el mismo, así que normalizamos el icono.
function asLibraryIcon(icon: unknown): LibraryIcon {
  return icon as LibraryIcon
}

function createAnimatedIcon(Icon: LibraryIcon, displayName: string) {
  function WrappedIcon({ className, ...props }: AnimatedIconProps) {
    return (
      <Icon
        aria-hidden="true"
        className={className ? `jovy-icon ${className}` : "jovy-icon"}
        {...props}
      />
    )
  }
  WrappedIcon.displayName = displayName
  return WrappedIcon
}

export const ArrowLeftIcon = createAnimatedIcon(asLibraryIcon(AnimatedArrowLeftIcon), "ArrowLeftIcon")
export const ArrowRightIcon = createAnimatedIcon(asLibraryIcon(AnimatedArrowRightIcon), "ArrowRightIcon")
export const BellIcon = createAnimatedIcon(asLibraryIcon(AnimatedBellIcon), "BellIcon")
export const CheckIcon = createAnimatedIcon(asLibraryIcon(AnimatedCheckIcon), "CheckIcon")
export const CloseIcon = createAnimatedIcon(asLibraryIcon(AnimatedXIcon), "CloseIcon")
export const MenuIcon = createAnimatedIcon(asLibraryIcon(AnimatedMenuIcon), "MenuIcon")
export const PackageIcon = createAnimatedIcon(asLibraryIcon(AnimatedPackageIcon), "PackageIcon")
export const PencilIcon = createAnimatedIcon(asLibraryIcon(AnimatedPencilIcon), "PencilIcon")
export const PlusIcon = createAnimatedIcon(asLibraryIcon(AnimatedPlusIcon), "PlusIcon")
export const CartIcon = createAnimatedIcon(asLibraryIcon(AnimatedShoppingCartIcon), "CartIcon")
export const LogOutIcon = createAnimatedIcon(asLibraryIcon(AnimatedLogOutIcon), "LogOutIcon")
export const TrashIcon = createAnimatedIcon(asLibraryIcon(AnimatedTrashIcon), "TrashIcon")
export const UserIcon = createAnimatedIcon(asLibraryIcon(AnimatedUserIcon), "UserIcon")

const HeartLibraryIcon = asLibraryIcon(AnimatedHeartIcon)
const BookmarkLibraryIcon = asLibraryIcon(AnimatedBookmarkIcon)

export function HeartIcon({
  filled = false,
  className,
  ...props
}: AnimatedIconProps & { filled?: boolean }) {
  const classes = ["jovy-icon", filled && "jovy-icon--filled", className]
    .filter(Boolean)
    .join(" ")
  return <HeartLibraryIcon aria-hidden="true" className={classes} {...props} />
}

export function BookmarkIcon({
  filled = false,
  className,
  ...props
}: AnimatedIconProps & { filled?: boolean }) {
  const classes = ["jovy-icon", filled && "jovy-icon--filled", className]
    .filter(Boolean)
    .join(" ")
  return <BookmarkLibraryIcon aria-hidden="true" className={classes} {...props} />
}
