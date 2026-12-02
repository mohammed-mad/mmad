import { useLocation } from "react-router-dom";
import Button from "@/components/ui/Button";
import { useLanguage, useT } from "@/i18n/LanguageContext";
import { useWorkshop } from "@/i18n/useLocalizedData";
import { VENUE_TIME_ZONE } from "@/lib/cal-booking";
import { buildWhatsAppContactUrl } from "@/lib/booking-links";
import { formatPrice } from "@/lib/format";

export interface BookingSuccessState {
  workshopSlug: string;
  workshopTitle: string;
  startTime?: string;
  endTime?: string;
  uid?: string;
  status?: string;
  participantCount?: number;
  totalPrice?: number;
  currency?: string;
  guestRequests?: number;
  venue?: string;
}

const isBookingSuccessState = (value: unknown): value is BookingSuccessState => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.workshopSlug !== "string" || typeof candidate.workshopTitle !== "string") return false;
  if (candidate.startTime !== undefined && typeof candidate.startTime !== "string") return false;
  if (candidate.endTime !== undefined && typeof candidate.endTime !== "string") return false;
  if (candidate.uid !== undefined && typeof candidate.uid !== "string") return false;
  if (candidate.status !== undefined && typeof candidate.status !== "string") return false;
  if (candidate.participantCount !== undefined && (!Number.isInteger(candidate.participantCount) || (candidate.participantCount as number) < 1)) return false;
  if (candidate.totalPrice !== undefined && (typeof candidate.totalPrice !== "number" || !Number.isFinite(candidate.totalPrice) || candidate.totalPrice < 0)) return false;
  if (candidate.currency !== undefined && (typeof candidate.currency !== "string" || !/^[A-Z]{3}$/.test(candidate.currency))) return false;
  if (candidate.guestRequests !== undefined && (!Number.isInteger(candidate.guestRequests) || (candidate.guestRequests as number) < 0)) return false;
  if (candidate.venue !== undefined && typeof candidate.venue !== "string") return false;
  return true;
};

const isValidDate = (value: string | undefined): value is string => Boolean(value && !Number.isNaN(new Date(value).getTime()));

/** Confirmation page reached after a successful Cal.com booking, or visited/reloaded directly. */
export default function BookingSuccess() {
  const t = useT();
  const { locale } = useLanguage();
  const location = useLocation();
  const state = isBookingSuccessState(location.state) ? location.state : null;
  const workshop = useWorkshop(state?.workshopSlug ?? "");

  const hasStart = state ? isValidDate(state.startTime) : false;
  const hasEnd = hasStart && state ? isValidDate(state.endTime) : false;
  const startDate = hasStart && state ? new Date(state.startTime as string) : null;
  const endDate = hasEnd && state ? new Date(state.endTime as string) : null;
  const isConfirmed = state ? state.status === undefined || state.status.toUpperCase() === "ACCEPTED" : false;
  const hasGuestRequests = Boolean(state?.guestRequests);
  const sessionText = startDate ? [
    startDate.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: VENUE_TIME_ZONE }),
    `${startDate.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: VENUE_TIME_ZONE })}${endDate ? ` – ${endDate.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: VENUE_TIME_ZONE })}` : ""}`,
  ].join(" · ") : "";
  const venue = state?.venue ?? workshop?.event?.venue ?? t.booking.locationText;
  const peopleText = state?.participantCount
    ? (hasGuestRequests ? t.booking.form.requestedPeople(state.participantCount) : t.booking.form.people(state.participantCount))
    : "";
  const totalText = state?.totalPrice !== undefined && state.currency
    ? `${hasGuestRequests ? t.booking.form.estimatedTotal : t.booking.form.total}: ${formatPrice(state.totalPrice, state.currency)}`
    : "";
  const paymentUrl = buildWhatsAppContactUrl([
    t.booking.paymentMessage,
    state?.workshopTitle,
    sessionText,
    venue,
    peopleText,
    totalText,
  ].filter(Boolean).join("\n"));

  return (
    <section className="page-container pb-20 pt-[200px] text-center">
      <h1 className="display text-[44px] leading-[1] text-navy lg:text-[56px]">
        {state ? (hasGuestRequests ? t.booking.guestRequestTitle : isConfirmed ? t.booking.successTitle : t.booking.pendingTitle) : t.booking.successGenericTitle}
      </h1>

      {state ? (
        <div className="mt-6">
          <p className="font-sans text-h3 text-navy">{state.workshopTitle}</p>
          {startDate && (
            <p className="mt-2 font-sans text-body text-navy-soft">
              {sessionText}
            </p>
          )}
          <p className="mt-2 font-sans text-body text-navy-soft">
            {venue}
          </p>
          {(peopleText || totalText) && <p className="mt-2 font-sans text-body text-navy">{[peopleText, totalText].filter(Boolean).join(" · ")}</p>}
          <p className="mt-4 font-sans text-body text-navy-soft">{isConfirmed ? t.booking.successEmail : t.booking.pendingText}</p>
          {hasGuestRequests && <p className="mx-auto mt-4 max-w-[620px] font-sans text-body text-navy">{t.booking.guestRequestPending(state.guestRequests!)}</p>}
        </div>
      ) : (
        <p className="mt-6 font-sans text-body text-navy-soft">{t.booking.successGeneric}</p>
      )}

      {state ? (
        <div className="mx-auto mt-8 max-w-[560px]">
          <h2 className="font-sans text-h3 text-navy">{t.booking.paymentNextTitle}</h2>
          <p className="mt-3 font-sans text-body text-navy-soft">{t.booking.paymentNextText}</p>
          <Button href={paymentUrl} target="_blank" rel="noopener noreferrer" arrow className="mt-6 max-w-full whitespace-normal">
            {t.booking.paymentWhatsapp}
          </Button>
        </div>
      ) : (
        <Button to="/workshops" arrow className="mt-8">
          {t.booking.backToWorkshops}
        </Button>
      )}
    </section>
  );
}
