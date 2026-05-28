interface UserAvatarProps {
  imageUrl?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size?: number;
}

export default function UserAvatar({
  imageUrl,
  firstName,
  lastName,
  size = 40,
}: UserAvatarProps) {
  const initials =
    [firstName?.[0], lastName?.[0]].filter(Boolean).join("").toUpperCase() ||
    "?";

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={initials}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-full object-cover flex-shrink-0"
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full gradient-bg flex items-center justify-center text-white font-bold flex-shrink-0 text-sm"
    >
      {initials}
    </div>
  );
}
