import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "./Login";
import { ejecutarLogin, validarLogin } from "../controllers/authController";
import { guardarSesion, obtenerSesion } from "../services/authSession";

jest.mock("../controllers/authController", () => ({
    ejecutarLogin: jest.fn(),
    validarLogin: jest.fn(() => ({ success: true, errors: {} }))
}));

jest.mock("../services/authSession", () => ({
    guardarSesion: jest.fn(),
    obtenerSesion: jest.fn()
}));

test("saves a customer session without a linked personal profile", async () => {
    obtenerSesion.mockReturnValue(null);
    validarLogin.mockReturnValue({ success: true, errors: {} });
    ejecutarLogin.mockResolvedValue({
        success: true,
        usuario: { id_usuario: 24, id_cliente: null, es_cliente: true, id_empleado: null },
        roles: [],
        modulos: [],
        token: "token-cliente",
        expiraEn: Date.now() + 60_000
    });

    render(
        <MemoryRouter>
            <Login />
        </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Usuario"), { target: { value: "cliente-ica" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "clave-segura-123" } });
    fireEvent.click(screen.getByRole("button", { name: /Iniciar sesión/ }));

    await waitFor(() => expect(guardarSesion).toHaveBeenCalledWith(
        expect.objectContaining({ usuario: expect.objectContaining({ id_cliente: null, es_cliente: true }) }),
        false
    ));
});

test("rejects a roleless account that is not identified as a customer", async () => {
    obtenerSesion.mockReturnValue(null);
    validarLogin.mockReturnValue({ success: true, errors: {} });
    ejecutarLogin.mockResolvedValue({
        success: true,
        usuario: { id_usuario: 24, id_cliente: null },
        roles: [],
        token: "token-sin-rol",
        expiraEn: Date.now() + 60_000
    });

    render(
        <MemoryRouter>
            <Login />
        </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText("Usuario"), { target: { value: "sin-rol" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "clave-segura-123" } });
    fireEvent.click(screen.getByRole("button", { name: /Iniciar sesión/ }));

    expect(await screen.findByText(/no tiene un rol interno/)).toBeInTheDocument();
    expect(guardarSesion).not.toHaveBeenCalled();
});
