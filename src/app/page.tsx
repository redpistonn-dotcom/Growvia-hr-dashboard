import Image from "next/image";
import { SignInForm } from "@/components/sign-in-form";

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-night lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <section className="flex flex-col justify-center px-6 py-8 lg:px-14">
        <h1 className="sr-only">Growvia Employee Portal</h1>
        <Image
          src="/growvia-logo.png"
          alt="Growvia, web and product development consulting"
          width={600}
          height={192}
          preload
          className="h-auto w-full max-w-64 lg:max-w-xl"
        />
        <p className="mt-10 hidden max-w-md text-xl leading-relaxed text-white/75 lg:block">
          Attendance, timesheets, leave and payslips for the Growvia team.
        </p>
      </section>
      <section className="flex items-start justify-center rounded-t-3xl bg-canvas px-6 py-9 lg:items-center lg:rounded-none lg:rounded-l-3xl">
        <SignInForm />
      </section>
    </main>
  );
}
