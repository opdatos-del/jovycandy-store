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

export const ArrowLeftIcon = createAnimatedIcon(AnimatedArrowLeftIcon, "ArrowLeftIcon")
export const ArrowRightIcon = createAnimatedIcon(AnimatedArrowRightIcon, "ArrowRightIcon")
export const BellIcon = createAnimatedIcon(AnimatedBellIcon, "BellIcon")
export const CheckIcon = createAnimatedIcon(AnimatedCheckIcon, "CheckIcon")
export const CloseIcon = createAnimatedIcon(AnimatedXIcon, "CloseIcon")
export const MenuIcon = createAnimatedIcon(AnimatedMenuIcon, "MenuIcon")
export const PackageIcon = createAnimatedIcon(AnimatedPackageIcon, "PackageIcon")
export const PencilIcon = createAnimatedIcon(AnimatedPencilIcon, "PencilIcon")
export const PlusIcon = createAnimatedIcon(AnimatedPlusIcon, "PlusIcon")
export const CartIcon = createAnimatedIcon(AnimatedShoppingCartIcon, "CartIcon")
export const LogOutIcon = createAnimatedIcon(AnimatedLogOutIcon, "LogOutIcon")
export const TrashIcon = createAnimatedIcon(AnimatedTrashIcon, "TrashIcon")
export const UserIcon = createAnimatedIcon(AnimatedUserIcon, "UserIcon")

export function HeartIcon({
  filled = false,
  className,
  ...props
}: AnimatedIconProps & { filled?: boolean }) {
  const classes = ["jovy-icon", filled && "jovy-icon--filled", className]
    .filter(Boolean)
    .join(" ")
  return <AnimatedHeartIcon aria-hidden="true" className={classes} {...props} />
}

export function BookmarkIcon({
  filled = false,
  className,
  ...props
}: AnimatedIconProps & { filled?: boolean }) {
  const classes = ["jovy-icon", filled && "jovy-icon--filled", className]
    .filter(Boolean)
    .join(" ")
  return <AnimatedBookmarkIcon aria-hidden="true" className={classes} {...props} />
}
