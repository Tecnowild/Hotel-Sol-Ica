import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Respaldos from "./Respaldos";
import { descargarRespaldoAdmin } from "../services/adminRespaldosService";

jest.mock("../services/adminRespaldosService", () => ({
    descargarRespaldoAdmin: jest.fn(),
}));

beforeEach(() => {
    descargarRespaldoAdmin.mockReset();
});

test("descarga el respaldo y confirma el resultado", async () => {
    descargarRespaldoAdmin.mockResolvedValue("respaldo-hotel-sol-ica-2026-12-03.json");
    render(<Respaldos />);

    fireEvent.click(screen.getByRole("button", { name: "Generar y descargar" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
        "respaldo-hotel-sol-ica-2026-12-03.json"
    );
    expect(descargarRespaldoAdmin).toHaveBeenCalledTimes(1);
});

test("muestra un error cuando no se puede generar el respaldo", async () => {
    descargarRespaldoAdmin.mockRejectedValue(new Error("No se pudo acceder a Supabase."));
    render(<Respaldos />);

    fireEvent.click(screen.getByRole("button", { name: "Generar y descargar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se pudo acceder a Supabase."
    );
    await waitFor(() =>
        expect(screen.getByRole("button", { name: "Generar y descargar" })).toBeEnabled()
    );
});
