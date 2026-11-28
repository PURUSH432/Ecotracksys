import { useMapsLibrary } from '@vis.gl/react-google-maps';
import React, { useCallback, useState } from 'react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import {
  isQuotaError,
  triggerQuotaExceeded,
  useMapsConfig,
} from '../utils/googleMaps';

interface AddressAutocompleteInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onPlaceResolved?: (details: {
    formattedAddress: string;
    location: google.maps.LatLngLiteral;
  }) => void;
  placeholder?: string;
  required?: boolean;
  inputClassName?: string;
  showLeadingIcon?: boolean;
}

const PlacesSuggestionController: React.FC<{
  query: string;
  open: boolean;
  onSelect: (details: {
    formattedAddress: string;
    location: google.maps.LatLngLiteral;
  }) => void;
  onClose: () => void;
}> = ({ query, open, onSelect, onClose }) => {
  const placesLib = useMapsLibrary('places');
  const { suggestions, isLoading, resetSession } = useAutocompleteSuggestions(
    query,
    open
  );

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['formattedAddress', 'location', 'displayName'],
        });
        const formattedAddress =
          place.formattedAddress ||
          suggestion.placePrediction.text.text ||
          query;
        const loc = place.location;
        if (loc) {
          onSelect({
            formattedAddress,
            location: { lat: loc.lat(), lng: loc.lng() },
          });
        } else {
          onSelect({
            formattedAddress,
            location: { lat: 37.7749, lng: -122.4194 },
          });
        }
        resetSession();
        onClose();
      } catch (err) {
        if (isQuotaError(err)) {
          triggerQuotaExceeded();
        }
        onClose();
      }
    },
    [placesLib, query, onSelect, resetSession, onClose]
  );

  if (!open || (!isLoading && suggestions.length === 0)) return null;

  return (
    <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl bg-surface-container-lowest shadow-lg ring-1 ring-outline-variant/40 overflow-hidden">
      {isLoading && suggestions.length === 0 ? (
        <div className="px-3.5 py-2.5 text-xs text-on-surface-variant flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] animate-spin text-primary">
            progress_activity
          </span>
          <span>Searching verified addresses...</span>
        </div>
      ) : (
        <ul className="max-h-52 overflow-y-auto divide-y divide-surface-container-low">
          {suggestions.map((suggestion, idx) => {
            const label = suggestion.placePrediction?.text.text;
            if (!label) return null;
            return (
              <li key={`${label}-${idx}`}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    void handleSelectSuggestion(suggestion);
                  }}
                  className="w-full text-left px-3.5 py-2.5 text-xs text-on-surface hover:bg-surface-container-low flex items-start gap-2.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary mt-0.5 shrink-0">
                    location_on
                  </span>
                  <span className="line-clamp-2">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const AddressAutocompleteInput: React.FC<AddressAutocompleteInputProps> = ({
  id,
  value,
  onChange,
  onPlaceResolved,
  placeholder,
  required,
  inputClassName,
  showLeadingIcon = true,
}) => {
  const { hasMapsKey } = useMapsConfig();
  const [focused, setFocused] = useState(false);

  return (
    <div className="relative w-full">
      <div className="relative flex items-center">
        {showLeadingIcon && (
          <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none">
            location_on
          </span>
        )}
        <input
          id={id}
          type="text"
          required={required}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => setFocused(true)}
          onBlur={() => {
            window.setTimeout(() => setFocused(false), 180);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setFocused(true);
          }}
          className={
            inputClassName ||
            `w-full h-[48px] ${
              showLeadingIcon ? 'pl-10' : 'pl-3.5'
            } pr-4 rounded-xl bg-surface-container-low text-on-surface text-sm focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/30`
          }
        />
      </div>

      {hasMapsKey && (
        <PlacesSuggestionController
          query={value}
          open={focused}
          onClose={() => setFocused(false)}
          onSelect={(details) => {
            onChange(details.formattedAddress);
            onPlaceResolved?.(details);
          }}
        />
      )}
    </div>
  );
};
