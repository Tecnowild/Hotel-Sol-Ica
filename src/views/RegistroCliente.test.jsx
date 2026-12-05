import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import RegistroCliente from "./RegistroCliente";
import { registrarCuentaCliente } from "../services/authService";

jest.mock("../services/authService", () => ({
    registrarCuentaCliente: jest.fn()
}));

beforeEach(() => {
    registrarCuentaCliente.mockReset().mockResolvedValue({ success: true });
});

test("registra un cliente solo con usuario, correo y contraseña", async () => {
    render(
        <MemoryRouter>
            <RegistroCliente />
        </MemoryRouter>
    );

    await userEvent.type(screen.getByLabelText(/Usuario/), "cliente.ica");
    await userEvent.type(screen.getByLabelText("Correo electrónico *"), "luis@example.com");
    await userEvent.type(screen.getByLabelText(/Contraseña \*/), "clave-segura-123");
    await userEvent.type(screen.getByLabelText("Confirmar contraseña *"), "clave-segura-123");
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(registrarCuentaCliente).toHaveBeenCalledWith({
        logeo: "cliente.ica",
        email: "luis@example.com",
        clave: "clave-segura-123"
    }));
    expect(await screen.findByRole("heading", { name: "Cuenta de cliente creada" })).toBeInTheDocument();
});

test("does not submit when password confirmation does not match", async () => {
    render(
        <MemoryRouter>
            <RegistroCliente />
        </MemoryRouter>
    );
    await userEvent.type(screen.getByLabelText(/Usuario/), "cliente.ica");
    await userEvent.type(screen.getByLabelText("Correo electrónico *"), "luis@example.com");
    await userEvent.type(screen.getByLabelText(/Contraseña \*/), "clave-segura-123");
    await userEvent.type(screen.getByLabelText("Confirmar contraseña *"), "otra-clave-123");
    fireEvent.submit(screen.getByRole("button", { name: "Crear cuenta" }).closest("form"));

    expect(await screen.findByRole("alert")).toHaveTextContent("Las contraseñas no coinciden.");
    expect(registrarCuentaCliente).not.toHaveBeenCalled();
});
