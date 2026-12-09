import { useEffect } from 'react';

/** Sets the browser tab title, e.g. "Applications | InternTrack". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | InternTrack` : 'InternTrack';
  }, [title]);
}
