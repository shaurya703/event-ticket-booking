import { screen, waitFor } from "@testing-library/react";
import { ApiError } from "../api/client";
import { SESSION_STORAGE_KEY } from "../app/AppProviders";
import { adminSession, userSession } from "../test/factories";
import { renderApp } from "../test/render";

describe("signing in", () => {
  it("signs the user in and shows the events page", async () => {
    const login = vi.fn(() => Promise.resolve(userSession));
    const { user } = renderApp({ route: "/login", api: { login } });

    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse-9");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "Upcoming events" })).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith({ email: "asha@example.com", password: "correct-horse-9" });
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? "null")).toEqual(userSession);
  });

  it("shows why sign-in failed and stays on the form", async () => {
    const login = vi.fn(() =>
      Promise.reject(new ApiError(401, "INVALID_CREDENTIALS", "Incorrect email or password.")),
    );
    const { user } = renderApp({ route: "/login", api: { login } });

    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("links to registration", async () => {
    const { user } = renderApp({ route: "/login" });

    await user.click(screen.getByRole("link", { name: "Create an account" }));

    expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
  });
});

describe("registering", () => {
  const fillForm = async (user: ReturnType<typeof renderApp>["user"]) => {
    await user.type(screen.getByLabelText("Full name"), "Asha Rao");
    await user.type(screen.getByLabelText("Email"), "asha@example.com");
    await user.type(screen.getByLabelText("Password"), "correct-horse-9");
    await user.click(screen.getByRole("button", { name: "Create account" }));
  };

  it("creates the account and shows the events page", async () => {
    const register = vi.fn(() => Promise.resolve(userSession));
    const { user } = renderApp({ route: "/register", api: { register } });

    await fillForm(user);

    expect(await screen.findByRole("heading", { name: "Upcoming events" })).toBeInTheDocument();
    expect(register).toHaveBeenCalledWith({
      name: "Asha Rao",
      email: "asha@example.com",
      password: "correct-horse-9",
    });
  });

  it("shows the server's message next to the field it is about", async () => {
    const register = vi.fn(() =>
      Promise.reject(
        new ApiError(400, "VALIDATION_ERROR", "Some of the submitted values are invalid.", {
          password: "Password must be at least 8 characters.",
        }),
      ),
    );
    const { user } = renderApp({ route: "/register", api: { register } });

    await fillForm(user);

    expect(await screen.findByText("Password must be at least 8 characters.")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInvalid();
  });

  it("says so when the email is already registered", async () => {
    const register = vi.fn(() =>
      Promise.reject(
        new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists."),
      ),
    );
    const { user } = renderApp({ route: "/register", api: { register } });

    await fillForm(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists.",
    );
  });
});

describe("access control", () => {
  it("sends signed-out visitors to the sign-in page", () => {
    renderApp({ route: "/bookings" });

    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("takes signed-in users away from the sign-in page", async () => {
    renderApp({ route: "/login", session: userSession });

    expect(await screen.findByRole("heading", { name: "Upcoming events" })).toBeInTheDocument();
  });

  it("shows the admin link only to admins", async () => {
    renderApp({ session: userSession });
    await screen.findByRole("heading", { name: "Upcoming events" });

    expect(screen.getByRole("link", { name: "My bookings" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Manage events" })).not.toBeInTheDocument();
  });

  it("shows admins the admin link", async () => {
    renderApp({ session: adminSession });

    expect(await screen.findByRole("link", { name: "Manage events" })).toBeInTheDocument();
  });

  it("keeps ordinary users out of the admin page", async () => {
    renderApp({ route: "/admin", session: userSession });

    expect(await screen.findByRole("heading", { name: "Upcoming events" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Manage events" })).not.toBeInTheDocument();
  });

  it("signs out, clears the session and returns to sign-in", async () => {
    const { user } = renderApp({ session: userSession });

    await user.click(await screen.findByRole("button", { name: "Sign out" }));

    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it("signs out when the API rejects the session", async () => {
    const { apiOptions } = renderApp({ session: userSession });
    await screen.findByRole("heading", { name: "Upcoming events" });

    apiOptions().onUnauthorized();

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument(),
    );
  });

  it("gives the API client the current token", async () => {
    const { apiOptions } = renderApp({ session: userSession });
    await screen.findByRole("heading", { name: "Upcoming events" });

    expect(apiOptions().getToken()).toBe("user-token");
  });

  it("shows a not-found page for unknown addresses", async () => {
    renderApp({ route: "/nowhere", session: userSession });

    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
