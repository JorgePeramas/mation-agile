import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StoreProvider } from '../context/StoreContext';
import { MemoryStore, type MemorySeed } from '../data/memoryStore';

interface Options {
  seed?: MemorySeed;
  store?: MemoryStore;
  route?: string;
}

/**
 * Render a component tree wired to an in-memory store and router, returning the
 * store instance so tests can assert on persisted state.
 */
export function renderWithStore(ui: ReactElement, options: Options = {}) {
  const store = options.store ?? new MemoryStore(options.seed);
  const result = render(
    <MemoryRouter initialEntries={[options.route ?? '/']}>
      <StoreProvider store={store}>{ui}</StoreProvider>
    </MemoryRouter>,
  );
  return { store, ...result };
}
