import { catchError, map, Observable, of, startWith } from 'rxjs';
import { errorMessage } from './api-error';

/** A request is always in exactly one of these states, so a page cannot show two at once. */
export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

export function toLoadState<T>() {
  return (source: Observable<T>): Observable<LoadState<T>> =>
    source.pipe(
      map((data): LoadState<T> => ({ status: 'ready', data })),
      catchError((error) => of<LoadState<T>>({ status: 'error', message: errorMessage(error) })),
      startWith<LoadState<T>>({ status: 'loading' }),
    );
}
