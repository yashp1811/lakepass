import Script from "next/script";
import { Anchor, Fish, MapPin, Phone, Ship } from "lucide-react";

export const metadata = {
  title: "Eagle Cove Marina — demo host site",
};

/**
 * A stand-in for a marina's OWN website (not Lake Pass), demonstrating the
 * embeddable booking widget exactly as a marina would integrate it:
 *
 *   <div data-lakepass-widget data-marina="eagle-cove"></div>
 *   <script src="https://lakepass-host/embed.js" async></script>
 */
export default function EmbedDemoPage() {
  return (
    <div className="min-h-screen bg-[#fdf8f0]" style={{ fontFamily: "Georgia, serif" }}>
      {/* Marina's own site header — intentionally different design language */}
      <header className="bg-[#1a3a4a] text-[#f3e9d8]">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Anchor size={28} />
            <div>
              <h1 className="text-xl font-bold tracking-wide">EAGLE COVE MARINA</h1>
              <p className="text-xs opacity-75">Est. 1987 · Table Rock Lake, Missouri</p>
            </div>
          </div>
          <nav className="hidden sm:flex gap-6 text-sm">
            <span className="opacity-75">Ship Store</span>
            <span className="opacity-75">Slips</span>
            <span className="border-b-2 border-[#e8b15c] pb-0.5">Boat Rentals</span>
            <span className="opacity-75">Contact</span>
          </nav>
        </div>
      </header>

      <div className="bg-[#e8b15c] text-[#1a3a4a] text-center text-sm py-2 px-4 font-semibold">
        This page simulates a marina&apos;s own website. The booking form below is the
        embedded Lake Pass widget — two lines of HTML.
      </div>

      <main className="max-w-5xl mx-auto px-6 py-12 grid lg:grid-cols-2 gap-12">
        <div>
          <h2 className="text-3xl font-bold text-[#1a3a4a]">Rent a boat on Table Rock Lake</h2>
          <p className="mt-4 text-[#4a5a5a] leading-relaxed">
            Family-owned for three generations, Eagle Cove keeps the cleanest
            rental fleet on the north shore. Pick your boat, pick your day, and
            we&apos;ll have it fueled and floating when you arrive.
          </p>
          <ul className="mt-6 space-y-3 text-[#4a5a5a]">
            <li className="flex items-center gap-3">
              <Ship size={18} className="text-[#1a3a4a]" /> Pontoons, ski boats &amp; jet skis
            </li>
            <li className="flex items-center gap-3">
              <Fish size={18} className="text-[#1a3a4a]" /> Fishing rigs with sonar &amp; live wells
            </li>
            <li className="flex items-center gap-3">
              <MapPin size={18} className="text-[#1a3a4a]" /> 5305 Lakeshore Dr, Branson West, MO
            </li>
            <li className="flex items-center gap-3">
              <Phone size={18} className="text-[#1a3a4a]" /> (417) 555-0142
            </li>
          </ul>

          <div className="mt-8 rounded-lg bg-white border border-[#e3d5bb] p-4 text-xs text-[#4a5a5a] font-mono leading-relaxed">
            <div className="text-[#1a3a4a] font-bold mb-2" style={{ fontFamily: "Georgia, serif" }}>
              The integration, in full:
            </div>
            &lt;div data-lakepass-widget data-marina=&quot;eagle-cove&quot;
            data-primary=&quot;#1a3a4a&quot;&gt;&lt;/div&gt;
            <br />
            &lt;script src=&quot;https://lakepass.example/embed.js&quot; async&gt;&lt;/script&gt;
          </div>
        </div>

        <div>
          {/* The actual embed */}
          <div data-lakepass-widget data-marina="eagle-cove" data-primary="#1a3a4a"></div>
          <Script src="/embed.js" strategy="afterInteractive" />
        </div>
      </main>

      <footer className="bg-[#1a3a4a] text-[#f3e9d8] text-center text-xs py-6 opacity-90">
        © Eagle Cove Marina · Open 7 days, Memorial Day–Labor Day
      </footer>
    </div>
  );
}
