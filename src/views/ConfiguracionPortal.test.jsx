import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ConfiguracionPortal from "./ConfiguracionPortal";
import {
    actualizarPublicacionPortal,
    obtenerCatalogoPortalAdmin
} from "../services/portalPublicoService";

jest.mock("../services/portalPublicoService", () => ({
    actualizarDescripcionCategoriaPortal: jest.fn(),
    actualizarPublicacionPortal: jest.fn(),
    obtenerCatalogoPortalAdmin: jest.fn()
}));

beforeEach(() => {
    obtenerCatalogoPortalAdmin.mockResolvedValue({
        habitaciones: [{
            id_categoria: 2,
            nombre: "SIMPLE",
            precio: 75,
            cantidad_habitaciones: 4,
            publicar_en_portal: false,
            descripcion_portal: ""
        }],
        servicios: []
    });
    actualizarPublicacionPortal.mockResolvedValue({});
});

test("publishes a room category only after an administrator chooses to show it", async () => {
    render(<ConfiguracionPortal />);

    const control = await screen.findByRole("switch", { name: "Publicar SIMPLE" });
    expect(control).toHaveAttribute("aria-checked", "false");

    fireEvent.click(control);

    await waitFor(() => expect(actualizarPublicacionPortal).toHaveBeenCalledWith(
        "categoria",
        2,
        true
    ));
    expect(await screen.findByText(/SIMPLE ya aparece en el portal público/)).toBeInTheDocument();
});
