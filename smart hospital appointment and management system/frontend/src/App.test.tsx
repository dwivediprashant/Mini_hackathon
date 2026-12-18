import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CareQueue dashboard", () => {
  it("registers a patient through the REST API", async () => {
    const patient = {
      id: 12,
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "9876543210",
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === "/api/patients" && init?.method === "POST") {
        return {
          ok: true,
          status: 201,
          json: async () => patient,
        } as Response;
      }
      if (String(input) === "/api/patients") {
        return { ok: true, status: 200, json: async () => [] } as Response;
      }
      return { ok: true, status: 200, json: async () => [] } as Response;
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Asha Rao" },
    });
    fireEvent.change(screen.getByLabelText("Patient email"), {
      target: { value: "asha@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "9876543210" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Register patient" }));

    await screen.findByText("Patient Asha Rao registered.");
    const postCall = fetchMock.mock.calls.find(
      ([path, options]) => String(path) === "/api/patients" && options?.method === "POST",
    );
    expect(postCall).toBeDefined();
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      name: "Asha Rao",
      email: "asha@example.com",
      phone: "9876543210",
    });
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Patient" })).toHaveValue("12"));
  });

  it("shows every doctor and provides a link back to the dashboard", async () => {
    const doctors = Array.from({ length: 5 }, (_, index) => ({
      id: index + 1,
      name: `Doctor ${index + 1}`,
      email: `doctor${index + 1}@example.com`,
      specialization: "General Medicine",
      available: true,
    }));
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/doctors") {
        return { ok: true, status: 200, json: async () => doctors } as Response;
      }
      return { ok: true, status: 200, json: async () => [] } as Response;
    }));
    render(<App />);

    await screen.findAllByText("Doctor 4");
    const viewAllLink = screen.getByRole("link", { name: "View all doctors →" });
    expect(viewAllLink).toHaveAttribute("href", "#all-doctors");
    fireEvent.click(viewAllLink);

    const allDoctorsDialog = screen.getByRole("dialog", { name: "All doctors" });
    expect(within(allDoctorsDialog).getByText("Doctor 5")).toBeInTheDocument();
    expect(within(allDoctorsDialog).getByRole("link", { name: "← Back to dashboard" }))
      .toHaveAttribute("href", "#dashboard");
  });

  it("opens the registered patients directory from the Patients tab", async () => {
    const patients = [
      { id: 21, name: "Mina Patel", email: "mina@example.com", phone: "9876543210" },
      { id: 22, name: "Arun Shah", email: "arun@example.com", phone: "9876501234" },
    ];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/patients") {
        return { ok: true, status: 200, json: async () => patients } as Response;
      }
      return { ok: true, status: 200, json: async () => [] } as Response;
    }));
    render(<App />);

    await screen.findByText("Mina Patel");
    const patientsTab = screen.getByRole("link", { name: "♙ Patients" });
    expect(patientsTab).toHaveAttribute("href", "#all-patients");
    fireEvent.click(patientsTab);

    const patientsPage = screen.getByRole("region", { name: "Registered patients" });
    expect(within(patientsPage).getByText("Mina Patel")).toBeInTheDocument();
    expect(within(patientsPage).getByText("arun@example.com")).toBeInTheDocument();
    expect(within(patientsPage).getByRole("link", { name: "← Back to dashboard" }))
      .toHaveAttribute("href", "#dashboard");
  });
});
