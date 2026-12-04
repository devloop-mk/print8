import Image from 'next/image';
import { cn } from '@/lib/utils';

export function ChristmasFamilyPackCoverImage({
  src,
  alt,
  className,
  priority,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative aspect-[4/3] w-full overflow-hidden bg-[#f3efe6]',
        className,
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
        className="object-cover object-center transition duration-300 group-hover:scale-[1.02]"
      />
    </div>
  );
}