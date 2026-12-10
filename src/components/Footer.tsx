import { brand } from "@/config/brand";
import { getLang } from "@/lib/i18n-server";
import { dict } from "@/lib/i18n";

export default async function Footer() {
  const lang = await getLang();
  const d = dict[lang];

  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-3 md:px-12">
        <div>
          <p className="overline mb-3">{brand.nameShort}</p>
          <p className="display text-xl">
            {d.footerTagline1}
            <br />
            {d.footerTagline2}
          </p>
        </div>
        <div className="text-sm text-bone-dim">
          <p className="overline mb-3">{d.contact}</p>
          <p>{brand.address}</p>
          <p className="mt-2">{brand.phone}</p>
          <p className="mt-2">{brand.email}</p>
        </div>
        <div className="text-sm text-bone-dim">
          <p className="overline mb-3">{d.legal}</p>
          <p>{d.cancellation}</p>
          <p className="mt-2">© {new Date().getFullYear()} {brand.nameShort}</p>
        </div>
      </div>
    </footer>
  );
}
