import React, { useState } from 'react';
import { ScheduledPickup, ScreenView } from '../types/ecotrack';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';

interface SchedulePickupProps {
  pickups: ScheduledPickup[];
  defaultAddress: string;
  remainingQuota: number;
  onCreatePickup: (pickup: Omit<ScheduledPickup, 'id' | 'pickupCode' | 'status'>) => Promise<ScheduledPickup>;
  onCancelPickup: (id: string) => Promise<void> | void;
  onReschedulePickup: (id: string, newDateLabel: string, newDayShort: string, newDayNumber: string, newWindow: string) => Promise<void> | void;
  onNavigate: (screen: ScreenView) => void;
}

const DATE_OPTIONS = [
  { id: 'thu-24', dayShort: 'Thu', dayNumber: '24', sub: 'Today', fullLabel: 'Thu, Oct 24 (Today)' },
  { id: 'fri-25', dayShort: 'Fri', dayNumber: '25', sub: 'Optimal', fullLabel: 'Fri, Oct 25 (Tomorrow)' },
  { id: 'sat-26', dayShort: 'Sat', dayNumber: '26', sub: 'Weekend', fullLabel: 'Sat, Oct 26' },
  { id: 'mon-28', dayShort: 'Mon', dayNumber: '28', sub: 'Open', fullLabel: 'Mon, Oct 28' },
  { id: 'tue-29', dayShort: 'Tue', dayNumber: '29', sub: 'Open', fullLabel: 'Tue, Oct 29' },
];

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning Window', range: '08:00 AM – 11:00 AM', icon: 'wb_sunny', popular: false },
  { id: 'afternoon', label: 'Afternoon Window', range: '01:00 PM – 04:00 PM', icon: 'routine', popular: true },
  { id: 'evening', label: 'Evening Window', range: '05:00 PM – 07:00 PM', icon: 'dark_mode', popular: false },
];

export const SchedulePickup: React.FC<SchedulePickupProps> = ({
  pickups,
  defaultAddress,
  remainingQuota,
  onCreatePickup,
  onCancelPickup,
  onReschedulePickup,
  onNavigate,
}) => {
  const [counts, setCounts] = useState({ recyclables: 3, ewaste: 1, furniture: 0 });
  const [selectedDateId, setSelectedDateId] = useState('fri-25');
  const [selectedSlotId, setSelectedSlotId] = useState('afternoon');
  const [address, setAddress] = useState(defaultAddress);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState(defaultAddress);
  const [instructions, setInstructions] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [bookedToast, setBookedToast] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);

  const totalItems = counts.recyclables + counts.ewaste + counts.furniture;
  const estimatedWeightKg = counts.recyclables * 4 + counts.ewaste * 6 + counts.furniture * 18;
  const activeDate = DATE_OPTIONS.find((d) => d.id === selectedDateId) ?? DATE_OPTIONS[1];
  const activeSlot = TIME_SLOTS.find((s) => s.id === selectedSlotId) ?? TIME_SLOTS[1];

  const updateCount = (key: keyof typeof counts, delta: number) => {
    setCounts((prev) => ({
      ...prev,
      [key]: Math.max(0, prev[key] + delta),
    }));
  };

  const insertQuickInstruction = (text: string) => {
    setInstructions((prev) => {
      if (!prev.trim()) return text;
      if (prev.includes(text)) return prev;
      return `${prev.trim()}; ${text}`;
    });
  };

  const handleSaveAddress = () => {
    if (addressDraft.trim()) {
      setAddress(addressDraft.trim());
    }
    setIsEditingAddress(false);
  };

  const handleBookPickup = async () => {
    if (totalItems === 0 || isBooking) return;
    setIsBooking(true);

    try {
      if (rescheduleTargetId) {
        const target = pickups.find((p) => p.id === rescheduleTargetId);
        await onReschedulePickup(
          rescheduleTargetId,
          `${activeDate.dayShort}, Oct ${activeDate.dayNumber}`,
          activeDate.dayShort,
          activeDate.dayNumber,
          activeSlot.range
        );
        setBookedToast(
          `Rescheduled ${target?.pickupCode || rescheduleTargetId} to ${activeDate.dayShort}, Oct ${activeDate.dayNumber} (${activeSlot.range}).`
        );
        setRescheduleTargetId(null);
      } else {
        const titleParts: string[] = [];
        if (counts.recyclables > 0) titleParts.push('Recyclables');
        if (counts.ewaste > 0) titleParts.push('E-Waste');
        if (counts.furniture > 0) titleParts.push('Bulk Furniture');

        const created = await onCreatePickup({
          title: titleParts.join(' & ') || 'Special Pickup',
          dateLabel: `${activeDate.dayShort}, Oct ${activeDate.dayNumber}`,
          dayShort: activeDate.dayShort,
          dayNumber: activeDate.dayNumber,
          timeWindow: activeSlot.range,
          address,
          zoneLabel: 'Serviceable Zone #14 (EcoHub Fast-Track)',
          estimatedWeightKg,
          items: { ...counts },
          instructions: instructions.trim() || undefined,
        });
        setBookedToast(
          `Booking ${created.pickupCode || created.id} confirmed for ${created.dateLabel} (${created.timeWindow})!`
        );
      }
    } finally {
      setIsBooking(false);
    }
  };

  const activePickups = pickups.filter((p) => p.status !== 'Cancelled');

  return (
    <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 pt-4 pb-24 lg:pb-12">
      {/* Header Intro */}
      <div className="mb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-secondary-container text-on-secondary-container">
            <span className="material-symbols-outlined text-[16px]">local_shipping</span>
          </span>
          <span className="text-xs text-primary tracking-wide font-semibold">
            Concierge Service
          </span>
        </div>
        <h1 className="text-[22px] lg:text-[26px] font-semibold text-on-surface tracking-tight">
          Schedule Special Pickup
        </h1>
        <p className="text-sm text-on-surface-variant mt-0.5">
          Book dedicated doorstep collection for recyclables or bulk waste.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Booking Steps 1-5 */}
        <div className="lg:col-span-7 space-y-4">
          {/* Step 1: Waste Type & Quantities */}
          <section className="bg-surface-container-lowest p-4 rounded-xl shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-xs text-on-surface font-bold">
                  1
                </span>
                <h2 className="text-sm font-semibold text-on-surface">Select Items &amp; Quantity</h2>
              </div>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {totalItems} item{totalItems === 1 ? '' : 's'} chosen · ~{estimatedWeightKg} kg
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  key: 'recyclables' as const,
                  title: 'Recyclables',
                  desc: 'Plastic bottles, glass & cartons',
                  icon: 'recycling',
                },
                {
                  key: 'ewaste' as const,
                  title: 'E-Waste',
                  desc: 'Cables, chargers & appliances',
                  icon: 'devices',
                },
                {
                  key: 'furniture' as const,
                  title: 'Furniture & Bulk',
                  desc: 'Wood frames, mattresses, desks',
                  icon: 'chair',
                },
              ].map((item) => {
                const count = counts[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low gap-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
                        <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">{item.desc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.title}`}
                        disabled={count === 0}
                        onClick={() => updateCount(item.key, -1)}
                        className="w-10 h-10 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface transition-transform active:scale-90 disabled:opacity-40 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">remove</span>
                      </button>
                      <span className="text-sm font-semibold text-on-surface w-6 text-center tabular-nums">
                        {count}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.title}`}
                        onClick={() => updateCount(item.key, 1)}
                        className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center transition-transform active:scale-90 shadow-xs cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">add</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Step 2: Pickup Date Selector */}
          <section
            id="date-picker-section"
            className={`bg-surface-container-lowest p-4 rounded-xl shadow-xs transition-all ${
              rescheduleTargetId ? 'ring-2 ring-primary' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-xs text-on-surface font-bold">
                  2
                </span>
                <h2 className="text-sm font-semibold text-on-surface">
                  {rescheduleTargetId ? `Reschedule ${rescheduleTargetId} Date` : 'Pickup Date'}
                </h2>
              </div>
              <span className="text-xs text-primary font-medium">{activeDate.fullLabel}</span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {DATE_OPTIONS.map((d) => {
                const selected = d.id === selectedDateId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDateId(d.id)}
                    className={`flex flex-col items-center justify-center py-3 px-1.5 rounded-xl transition-all active:scale-95 cursor-pointer ${
                      selected
                        ? 'bg-primary-container text-on-primary shadow-md'
                        : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    <span
                      className={`text-[11px] uppercase ${
                        selected ? 'opacity-90' : 'text-on-surface-variant'
                      }`}
                    >
                      {d.dayShort}
                    </span>
                    <span className="text-lg font-bold my-0.5 tabular-nums">{d.dayNumber}</span>
                    <span
                      className={`text-[11px] ${
                        selected ? 'opacity-90' : 'text-on-surface-variant'
                      }`}
                    >
                      {d.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Time Slot */}
          <section className="bg-surface-container-lowest p-4 rounded-xl shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-xs text-on-surface font-bold">
                3
              </span>
              <h2 className="text-sm font-semibold text-on-surface">Select Time Window</h2>
            </div>

            <div className="space-y-2">
              {TIME_SLOTS.map((slot) => {
                const selected = slot.id === selectedSlotId;
                return (
                  <label
                    key={slot.id}
                    className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                      selected
                        ? 'bg-surface-container-high ring-1 ring-primary/20'
                        : 'bg-surface-container-low hover:bg-surface-container'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[20px] ${
                          selected ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        {slot.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-on-surface">
                            {slot.label}
                          </span>
                          {slot.popular && (
                            <span className="text-[11px] font-semibold text-on-secondary-container bg-secondary-container px-2 py-0.5 rounded-full">
                              Popular
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-on-surface-variant tabular-nums">{slot.range}</p>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="pickup_slot"
                      checked={selected}
                      onChange={() => setSelectedSlotId(slot.id)}
                      className="w-4 h-4 accent-primary"
                    />
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 4: Address Card */}
          <section className="bg-surface-container-lowest p-4 rounded-xl shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-xs text-on-surface font-bold">
                  4
                </span>
                <h2 className="text-sm font-semibold text-on-surface">Pickup Address</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddressDraft(address);
                  setIsEditingAddress((prev) => !prev);
                }}
                className="text-xs text-primary hover:underline font-semibold flex items-center gap-1 min-h-[36px] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                <span>{isEditingAddress ? 'Cancel' : 'Change'}</span>
              </button>
            </div>

            {isEditingAddress ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1">
                  <AddressAutocompleteInput
                    value={addressDraft}
                    onChange={setAddressDraft}
                    onPlaceResolved={({ formattedAddress }) => {
                      setAddressDraft(formattedAddress);
                    }}
                    placeholder="Enter street address or apartment"
                    showLeadingIcon={false}
                    inputClassName="w-full h-11 px-3 rounded-lg bg-surface-container-low text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveAddress}
                  className="px-4 h-11 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-surface-tint cursor-pointer whitespace-nowrap"
                >
                  Save Address
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-surface-container-low flex items-start gap-3">
                <span className="material-symbols-outlined text-[22px] text-primary shrink-0 mt-0.5">
                  location_on
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-semibold text-on-surface truncate">
                      {address}
                    </span>
                    <span className="text-[11px] font-medium text-on-surface-variant">· Home</span>
                  </div>
                  <p className="text-xs text-on-surface-variant truncate">
                    Sector 4, Urban Eco District, City Centre
                  </p>
                  <p className="text-[11px] text-primary font-medium mt-1.5">
                    Serviceable Zone #14 (EcoHub Fast-Track)
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Step 5: Special Instructions */}
          <section className="bg-surface-container-lowest p-4 rounded-xl shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-surface-container flex items-center justify-center text-xs text-on-surface font-bold">
                  5
                </span>
                <h2 className="text-sm font-semibold text-on-surface">Special Instructions</h2>
              </div>
              <span className="text-xs text-on-surface-variant">Optional</span>
            </div>

            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Leave items near ground floor security gate..."
              className="w-full bg-surface-container-low text-on-surface placeholder:text-on-surface-variant/60 rounded-lg p-3 text-sm focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/30 resize-none"
            />
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => insertQuickInstruction('Leave near security desk')}
                className="text-xs px-3 py-1.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                + Near security desk
              </button>
              <button
                type="button"
                onClick={() => insertQuickInstruction('Ring apartment buzzer #4B')}
                className="text-xs px-3 py-1.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                + Buzzer #4B
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Summary, Confirm CTA & Upcoming Pickups */}
        <div className="lg:col-span-5 space-y-4">
          {/* Summary & Fee Card */}
          <section className="p-4 rounded-xl bg-secondary-container/40 flex items-start gap-3">
            <span className="material-symbols-outlined material-symbols-filled text-[22px] text-secondary mt-0.5 shrink-0">
              verified
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-on-secondary-fixed-variant">
                  Standard Municipal Pickup
                </span>
                <span className="bg-secondary-container text-on-secondary-container text-[11px] font-bold px-2 py-0.5 rounded-full">
                  FREE
                </span>
              </div>
              <p className="text-xs text-on-secondary-fixed-variant mt-1 leading-relaxed">
                Included in your active city waste dues quota (
                <span className="font-semibold tabular-nums">{remainingQuota} of 4</span> requests
                remaining this quarter).
              </p>
            </div>
          </section>

          {/* Confirm CTA */}
          <div>
            <button
              type="button"
              disabled={totalItems === 0 || isBooking}
              onClick={handleBookPickup}
              className="w-full h-12 bg-primary-container hover:bg-primary text-on-primary rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {isBooking ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                  <span>Securing Slot...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[20px]">calendar_today</span>
                  <span>
                    {rescheduleTargetId
                      ? `Confirm New Slot for ${rescheduleTargetId}`
                      : 'Confirm Schedule Request'}
                  </span>
                </>
              )}
            </button>

            {rescheduleTargetId && (
              <button
                type="button"
                onClick={() => setRescheduleTargetId(null)}
                className="w-full mt-2 py-2 text-xs font-medium text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                Cancel rescheduling
              </button>
            )}

            {bookedToast && (
              <div
                role="status"
                className="mt-3 p-3.5 rounded-xl bg-primary text-on-primary text-xs font-medium text-center shadow-md"
              >
                {bookedToast}
              </div>
            )}
          </div>

          {/* Scheduled Upcoming Pickups */}
          <section className="pt-2">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">
                  event_available
                </span>
                <h2 className="text-base font-semibold text-on-surface tabular-nums">
                  Scheduled Upcoming Pickups ({activePickups.length})
                </h2>
              </div>
            </div>

            {activePickups.length === 0 ? (
              <div className="bg-surface-container-lowest p-6 rounded-xl shadow-xs text-center">
                <p className="text-sm font-medium text-on-surface">No upcoming pickups scheduled</p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Select items and a time slot to book a free municipal pickup.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activePickups.map((pickup) => (
                  <div
                    key={pickup.id}
                    className="bg-surface-container-lowest p-4 rounded-xl shadow-xs space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-xl bg-surface-container flex flex-col items-center justify-center text-primary shrink-0">
                        <span className="text-[10px] uppercase font-bold leading-none">
                          {pickup.dayShort}
                        </span>
                        <span className="text-lg font-bold leading-tight tabular-nums">
                          {pickup.dayNumber}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-on-surface truncate">
                            {pickup.title}
                          </span>
                          <span className="text-[11px] font-mono text-on-surface-variant shrink-0">
                            {pickup.pickupCode || pickup.id}
                          </span>
                        </div>
                        <p className="text-xs text-secondary font-medium mt-0.5">
                          {pickup.status}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1 tabular-nums">
                          <span className="material-symbols-outlined text-[15px]">schedule</span>
                          {pickup.timeWindow}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1 truncate">
                          <span className="material-symbols-outlined text-[15px]">pin_drop</span>
                          {pickup.address}
                        </p>
                      </div>
                    </div>

                    {confirmCancelId === pickup.id ? (
                      <div className="p-3 rounded-lg bg-error-container/60 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-on-error-container">
                          Cancel this pickup?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-2.5 py-1.5 rounded-lg bg-surface text-xs font-medium text-on-surface cursor-pointer"
                          >
                            Keep
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onCancelPickup(pickup.id);
                              setConfirmCancelId(null);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-error text-on-error text-xs font-semibold cursor-pointer"
                          >
                            Confirm Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-surface-container-low flex items-center justify-between gap-2">
                        <span className="text-xs text-on-surface-variant tabular-nums">
                          Est. load: ~{pickup.estimatedWeightKg} kg
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(pickup.id)}
                            className="text-xs font-medium text-error hover:underline min-h-[36px] px-1 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleTargetId(pickup.id);
                              document
                                .getElementById('date-picker-section')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }}
                            className="text-xs text-primary font-semibold hover:underline flex items-center gap-0.5 min-h-[36px] px-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[15px]">update</span>
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('pickup-tracking')}
                            className="text-xs font-semibold text-primary bg-surface-container-low hover:bg-surface-container px-2.5 py-1.5 rounded-lg cursor-pointer"
                          >
                            Track
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
