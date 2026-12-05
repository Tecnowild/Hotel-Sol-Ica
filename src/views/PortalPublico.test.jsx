import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import PortalPublico from "./PortalPublico";
import { obtenerSesion } from "../services/authSession";
import {
    guardarBorradorReserva,
    obtenerCatalogoPublico,
    obtenerDisponibilidadPublica
} from "../services/portalPublicoService";

jest.mock("../services/authSession", () => ({
    obtenerSesion: jest.fn()
}));

jest.mock("../services/portalPublicoService", () => ({
    guardarBorradorReserva: jest.fn(),
    guardarConsultaContacto: jest.fn(),
    obtenerCatalogoPublico: jest.fn(),
    obtenerDisponibilidadPublica: jest.fn()
}));

const catalogo = {
    habitaciones: [{
        id_categoria: 5,
        nombre: "SIMPLE",
        precio: 80,
        cantidad_habitaciones: 2
    }],
    servicios: []
};

const renderPortal = () => render(
    <MemoryRouter initialEntries={["/"]}>
        <Routes>
            <Route path="/" element={<PortalPublico />} />
            <Route path="/login" element={<p>Inicio de sesión de clientes</p>} />
        </Routes>
    </MemoryRouter>
);

beforeEach(() => {
    obtenerSesion.mockReturnValue(null);
    obtenerCatalogoPublico.mockResolvedValue(catalogo);
    obtenerDisponibilidadPublica.mockResolvedValue([]);
    guardarBorradorReserva.mockReset();
});

test("muestra habitaciones públicas y conserva la selección al pedir inicio de sesión", async () => {
    renderPortal();

    expect(await screen.findByRole("heading", { name: "SIMPLE" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Solicitar habitación" }));

    expect(await screen.findByText("Inicio de sesión de clientes")).toBeInTheDocument();
    expect(guardarBorradorReserva).toHaveBeenCalledWith(expect.objectContaining({
        id_categoria: 5,
        categoria: "SIMPLE",
        cantidad_huespedes: 1
    }));
});

test("deshabilita la solicitud cuando la consulta indica que no hay disponibilidad", async () => {
    obtenerDisponibilidadPublica.mockResolvedValue([]);
    renderPortal();

    await screen.findByRole("heading", { name: "SIMPLE" });
    fireEvent.click(screen.getByRole("button", { name: "Consultar disponibilidad" }));

    await waitFor(() => expect(
        screen.getByRole("button", { name: "No disponible" })
    ).toBeDisabled());
});
