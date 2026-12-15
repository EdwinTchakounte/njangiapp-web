/**
 * Bibliothèque de composants partagés (design/DESIGN.md §6-7) : un composant par motif, réutilisé par toutes les
 * pages au lieu de styles recopiés.
 */
export { cx } from "@/lib/cx";
export * from "./tone";
export { IconBubble } from "./icon-bubble";
export { AmountText } from "./amount";
export { Button, ButtonLink, buttonClass, BUTTON_VARIANTS, type ButtonVariant } from "./button";
export { Field, Input, Select, Textarea } from "./form";
export { Card, CardHeader } from "./card";
export { Stat, KeyFigure } from "./stat";
export { Alert, Badge, StatusPill, EmptyState, Progress, Spinner } from "./feedback";
export { Tabs } from "./tabs";
export { Modal } from "./modal";
export { Logo, BRAND } from "./logo";
export { PageTitle } from "./page-title";
export { Photo, PhotoCredits } from "./photo";
export { ActionRow, DateTile, MoreLink, Skeleton } from "./links";
