export function SiteFooter() {
  return (
    <footer className="mt-16 bg-[#171717] text-white">
      <div className="mx-auto grid max-w-[1500px] gap-10 px-6 py-10 lg:grid-cols-[0.8fr_1.2fr] lg:px-10 lg:py-14">
        <div className="flex items-end">
          <div className="text-[220px] font-light leading-[0.8] tracking-[-0.08em] text-white">p</div>
        </div>
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-white/45">Archive Updates</p>
            <p className="mt-3 max-w-xl text-sm leading-7 text-white/70">
              Get updates on reference sets, prompt collections, product research drops, and new analysis tools.
            </p>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              <input
                readOnly
                value="Email"
                className="h-12 border border-white/12 bg-white/8 px-4 text-sm text-white/76 outline-none"
              />
              <input
                readOnly
                value="Name"
                className="h-12 border border-white/12 bg-white/8 px-4 text-sm text-white/76 outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-[12px] text-white/58">
            <div className="space-y-2">
              <p>Projects</p>
              <p>Collections</p>
              <p>Prompt Sets</p>
              <p>Uploads</p>
              <p>Privacy</p>
            </div>
            <div className="space-y-2">
              <p>Support</p>
              <p>Contact</p>
              <p>Changelog</p>
              <p>Archive</p>
              <p>Research</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
