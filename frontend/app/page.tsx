import { StartForm } from "@/components/start-form";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col px-4 pt-14 pb-6 sm:items-center sm:justify-center sm:p-12">
      <div className="flex w-full max-w-[480px] flex-1 flex-col gap-6 sm:flex-none sm:gap-8">
        <div className="flex flex-col gap-2 sm:gap-3 sm:text-center">
          <h1 className="font-display text-[40px] leading-[44px] font-extrabold tracking-[-0.03em] sm:text-[56px] sm:leading-[60px]">
            Geo<span className="text-primary">Bingo</span>
          </h1>
          <p className="text-muted sm:text-[17px] sm:leading-[26px]">
            Pick what to find, then spot it on Street View.
          </p>
        </div>
        <StartForm />
      </div>
    </main>
  );
}
