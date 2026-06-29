import { getInitials } from "@/lib/utils";

interface AvatarProps {
  src?: string;
  name: string;
  size?: "sm" | "md" | "lg";
  online?: boolean;
}

const sizes = { sm: "w-9 h-9 text-xs", md: "w-11 h-11 text-sm", lg: "w-16 h-16 text-lg" };

export default function Avatar({ src, name, size = "md", online }: AvatarProps) {
  return (
    <div className="relative flex-shrink-0">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          className={`${sizes[size]} rounded-full object-cover bg-signal-gray-200`}
        />
      ) : (
        <div
          className={`${sizes[size]} rounded-full bg-signal-blue flex items-center justify-center text-white font-medium`}
        >
          {getInitials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
            online ? "bg-signal-green" : "bg-signal-gray-400"
          }`}
        />
      )}
    </div>
  );
}
