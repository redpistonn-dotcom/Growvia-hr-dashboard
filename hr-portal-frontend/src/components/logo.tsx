import Image from "next/image";

/** Badge and wordmark. The wordmark is drawn for dark backgrounds. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <Image src="/growvia-mark.png" alt="" width={36} height={36} preload />
      <Image src="/growvia-wordmark.png" alt="Growvia" width={110} height={22} preload />
    </span>
  );
}
