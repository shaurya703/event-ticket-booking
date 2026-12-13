import { ApiError, createApi } from "./client";

type FetchArgs = Parameters<typeof fetch>;

const jsonResponse = (status: number, body?: unknown): Response =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function setup(response: Response | Error, { signedIn = true } = {}) {
  const token = signedIn ? "token-123" : undefined;
  const fetchMock = vi.fn<(...args: FetchArgs) => Promise<Response>>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  const onUnauthorized = vi.fn();
  const api = createApi({
    baseUrl: "https://api.test",
    getToken: () => token,
    onUnauthorized,
    fetch: fetchMock,
  });
  const lastCall = () => {
    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
    return { url: String(url), init: init ?? {} };
  };
  return { api, fetchMock, onUnauthorized, lastCall };
}

describe("createApi", () => {
  it("sends the bearer token with requests", async () => {
    const { api, lastCall } = setup(jsonResponse(200, []));

    await api.listEvents();

    expect(lastCall().url).toBe("https://api.test/api/events");
    expect(new Headers(lastCall().init.headers).get("Authorization")).toBe("Bearer token-123");
  });

  it("sends no Authorization header when signed out", async () => {
    const { api, lastCall } = setup(jsonResponse(200, { user: {}, token: "t" }), {
      signedIn: false,
    });

    await api.login({ email: "asha@example.com", password: "secret-password" });

    expect(new Headers(lastCall().init.headers).has("Authorization")).toBe(false);
    expect(lastCall().init.method).toBe("POST");
    expect(JSON.parse(String(lastCall().init.body))).toEqual({
      email: "asha@example.com",
      password: "secret-password",
    });
  });

  it("puts search filters in the query string", async () => {
    const { api, lastCall } = setup(jsonResponse(200, []));

    await api.searchEvents({ name: "rock night", maxPrice: "500" });

    expect(lastCall().url).toBe("https://api.test/api/events/search?name=rock+night&maxPrice=500");
  });

  it("books tickets for an event", async () => {
    const { api, lastCall } = setup(jsonResponse(201, { id: 7 }));

    const booking = await api.bookTickets(3, 2);

    expect(lastCall().url).toBe("https://api.test/api/events/3/book");
    expect(JSON.parse(String(lastCall().init.body))).toEqual({ tickets: 2 });
    expect(booking).toEqual({ id: 7 });
  });

  it("resolves with nothing for a 204 response", async () => {
    const { api, lastCall } = setup(jsonResponse(204));

    await expect(api.deleteEvent(3)).resolves.toBeUndefined();
    expect(lastCall().init.method).toBe("DELETE");
  });

  it("throws an ApiError carrying the server's message and field errors", async () => {
    const { api } = setup(
      jsonResponse(400, {
        error: {
          code: "VALIDATION_ERROR",
          message: "Some of the submitted values are invalid.",
          details: [{ field: "tickets", message: "Tickets must be a whole number of at least 1." }],
        },
      }),
    );

    const error = await api.bookTickets(3, 0).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Some of the submitted values are invalid.",
      fieldErrors: { tickets: "Tickets must be a whole number of at least 1." },
    });
  });

  it("signs the user out when the session is rejected", async () => {
    const { api, onUnauthorized } = setup(
      jsonResponse(401, { error: { code: "INVALID_TOKEN", message: "Your session is invalid or has expired." } }),
    );

    await expect(api.myBookings()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("does not sign anyone out for a wrong password", async () => {
    const { api, onUnauthorized } = setup(
      jsonResponse(401, { error: { code: "INVALID_CREDENTIALS", message: "Incorrect email or password." } }),
    );

    await expect(api.login({ email: "a@b.co", password: "x" })).rejects.toMatchObject({
      message: "Incorrect email or password.",
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("explains a network failure in plain words", async () => {
    const { api } = setup(new TypeError("Failed to fetch"));

    await expect(api.listEvents()).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Check your connection and try again.",
    });
  });

  it("copes with an error response that is not JSON", async () => {
    const { api } = setup(new Response("<html>Bad gateway</html>", { status: 502 }));

    await expect(api.listEvents()).rejects.toMatchObject({
      status: 502,
      message: "Something went wrong. Please try again.",
    });
  });
});
