import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isQuotaError, triggerQuotaExceeded } from '../utils/googleMaps';

export type UseAutocompleteSuggestionsReturn = {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  resetSession: () => void;
};

/**
 * Retrieves autocomplete suggestions using the modern Places API (New)
 * AutocompleteSuggestion.fetchAutocompleteSuggestions with session token bundling.
 */
export function useAutocompleteSuggestions(
  inputString: string,
  enabled: boolean,
  requestOptions: Partial<google.maps.places.AutocompleteRequest> = {}
): UseAutocompleteSuggestionsReturn {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !placesLib) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    const trimmed = inputString.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      const request: google.maps.places.AutocompleteRequest = {
        ...requestOptions,
        input: trimmed,
        sessionToken: sessionTokenRef.current,
      };

      setIsLoading(true);
      AutocompleteSuggestion.fetchAutocompleteSuggestions(request)
        .then(
          (res: { suggestions: google.maps.places.AutocompleteSuggestion[] }) => {
            if (cancelled) return;
            setSuggestions(res?.suggestions ?? []);
            setIsLoading(false);
          }
        )
        .catch((err: unknown) => {
          if (cancelled) return;
          setIsLoading(false);
          setSuggestions([]);
          if (isQuotaError(err)) {
            triggerQuotaExceeded();
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, inputString, enabled]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  return {
    suggestions,
    isLoading,
    resetSession,
  };
}
