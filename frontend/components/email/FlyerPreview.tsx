export type FlyerData = {
  headline: string;
  subheading?: string;
  bodyText?: string;
  bannerImageUrl?: string;
  promoRoute?: string;
  promoPrice?: string;
  travelWindow?: string;
  ctaLabel: string;
};

/** A to-scale visual mock of the branded HTML email the recipient actually
 * gets (see services/email/app/services/flyer_renderer.py) — same navy
 * header, same promo block, same red CTA — so staff see what they're
 * sending, not just a form of fields. */
export function FlyerPreview({ data }: { data: FlyerData }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-white text-[#0f2630] shadow-lg">
      <div className="bg-[color:var(--sw-navy)] px-5 py-3">
        <span className="text-[13px] font-bold tracking-wide text-white">SKYWARD AIRLINES</span>
      </div>
      {data.bannerImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={data.bannerImageUrl} alt="" className="block h-36 w-full object-cover" />
      )}
      <div className="px-5 py-5">
        <p className="mb-2 text-[12px] text-[#5b7480]">Hi there,</p>
        <h2 className="text-[1.15rem] font-extrabold leading-snug">{data.headline || "Your headline goes here"}</h2>
        {data.subheading && <p className="mt-1.5 text-[13px] leading-relaxed text-[#5b7480]">{data.subheading}</p>}
        {data.bodyText && <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed">{data.bodyText}</p>}

        {(data.promoRoute || data.promoPrice || data.travelWindow) && (
          <div className="mt-4 space-y-1.5 rounded-lg border border-[#e2e8ec] bg-[#f8fafb] p-3.5">
            {data.promoRoute && (
              <div className="flex justify-between text-[12.5px]">
                <span className="text-[#5b7480]">Route</span>
                <span className="font-semibold">{data.promoRoute}</span>
              </div>
            )}
            {data.promoPrice && (
              <div className="flex justify-between text-[12.5px]">
                <span className="text-[#5b7480]">Fare from</span>
                <span className="font-bold text-[color:var(--sw-red)]">{data.promoPrice}</span>
              </div>
            )}
            {data.travelWindow && (
              <div className="flex justify-between text-[12.5px]">
                <span className="text-[#5b7480]">Travel window</span>
                <span className="font-semibold">{data.travelWindow}</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          <span className="inline-block rounded-lg bg-[color:var(--sw-red)] px-5 py-2.5 text-[13px] font-bold text-white">
            {data.ctaLabel || "Book Now"}
          </span>
        </div>
      </div>
      <div className="border-t border-[#e2e8ec] px-5 py-3">
        <p className="text-[11px] leading-relaxed text-[#5b7480]">
          Skyward Airlines · Wilson Airport, Nairobi · skywardairlines.com
        </p>
      </div>
    </div>
  );
}
