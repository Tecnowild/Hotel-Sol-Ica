import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import CuentaCliente from "./CuentaCliente";
import { obtenerSesion } from "../services/authSession";
import {
    crearSolicitudReserva,
    eliminarBorradorReserva,
    obtenerBorradorReserva,
    obtenerSolicitudesCliente
} from "../services/portalPublicoService";

jest.mock("../services/authSession", () => ({
    cerrarSesion: jest.fn(),
    obtenerSesion: jest.fn()
}));

jest.mock("../services/portalPublicoService", () => ({
    crearSolicitudReserva: jest.fn(),
    eliminarBorradorReserva: jest.fn(),
    obtenerBorradorReserva: jest.fn(),
    obtenerSolicitudesCliente: jest.fn()
}));

beforeEach(() => {
    obtenerSesion.mockReturnValue({
        usuario: {
            id_usuario: 14,
            id_cliente: null,
            es_cliente: true,
            email: "luis@example.com",
            logeo: "cliente-ica"
        }
    });
    obtenerBorradorReserva.mockReturnValue({
        id_categoria: 3,
        categoria: "Simple",
        f_entrada: "2026-12-10",
        f_salida: "2026-12-12",
        cantidad_huespedes: 1
    });
    obtenerSolicitudesCliente.mockResolvedValue([]);
    crearSolicitudReserva.mockResolvedValue({ solicitud: { id_solicitud: 12 } });
    eliminarBorradorReserva.mockReset();
});

test("collects reservation contact details for a customer without a profile", async () => {
    render(
        <MemoryRouter>
            <CuentaCliente />
        </MemoryRouter>
    );

    await screen.findByRole("heading", { name: "Enviar solicitud de habitación" });
    await userEvent.type(screen.getByLabelText("Nombre del huésped *"), "Luis Huamán");
    await userEvent.type(screen.getByLabelText("Teléfono (opcional)"), "987654321");
    expect(screen.getByLabelText("Correo de contacto *")).toHaveValue("luis@example.com");
    fireEvent.submit(screen.getByRole("button", { name: "Enviar solicitud" }).closest("form"));

    await waitFor(() => expect(crearSolicitudReserva).toHaveBeenCalledWith({
        id_categoria: 3,
        f_entrada: "2026-12-10",
        f_salida: "2026-12-12",
        cantidad_huespedes: 1,
        nombre_contacto: "Luis Huamán",
        email_contacto: "luis@example.com",
        telefono_contacto: "987654321",
        mensaje: undefined
    }));
    expect(eliminarBorradorReserva).toHaveBeenCalled();
});
