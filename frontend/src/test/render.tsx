import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import type { Api, ApiOptions } from "../api/client";
import type { Session } from "../api/types";
import { AppProviders, SESSION_STORAGE_KEY } from "../app/AppProviders";
import { AppRoutes } from "../app/AppRoutes";

const unstubbed = (name: string) =>
  vi.fn(() => Promise.reject(new Error(`api.${name}() was called but the test did not stub it`)));

/**
 * An API double. Reads resolve with empty lists by default; writes must be
 * stubbed by the test that expects them, so an unexpected call fails loudly.
 */
export function createFakeApi(overrides: Partial<Api> = {}): Api {
  return {
    register: unstubbed("register"),
    login: unstubbed("login"),
    listEvents: vi.fn(() => Promise.resolve([])),
    searchEvents: vi.fn(() => Promise.resolve([])),
    createEvent: unstubbed("createEvent"),
    updateEvent: unstubbed("updateEvent"),
    deleteEvent: unstubbed("deleteEvent"),
    addSeats: unstubbed("addSeats"),
    bookTickets: unstubbed("bookTickets"),
    myBookings: vi.fn(() => Promise.resolve([])),
    cancelBooking: unstubbed("cancelBooking"),
    ...overrides,
  } as Api;
}

interface RenderOptions {
  api?: Partial<Api>;
  /** Start signed in as this session. */
  session?: Session;
}

function renderInApp(ui: ReactElement, route: string, { api = {}, session }: RenderOptions) {
  if (session) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  const fakeApi = createFakeApi(api);
  const captured: { options?: ApiOptions } = {};

  render(
    <MemoryRouter initialEntries={[route]}>
      <AppProviders
        apiFactory={(options) => {
          captured.options = options;
          return fakeApi;
        }}
      >
        {ui}
      </AppProviders>
    </MemoryRouter>,
  );
  return { api: fakeApi, user: userEvent.setup(), apiOptions: () => captured.options! };
}

/** Renders the whole application at `route`. */
export const renderApp = (options: RenderOptions & { route?: string } = {}) =>
  renderInApp(<AppRoutes />, options.route ?? "/", options);

/** Renders a single component inside the app's providers. */
export const renderWithProviders = (ui: ReactElement, options: RenderOptions = {}) =>
  renderInApp(ui, "/", options);
