import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import "./services/pwaInstall";
import Login from "./views/Login";
import RegistroCliente from "./views/RegistroCliente";
import PortalPublico from "./views/PortalPublico";
import CuentaCliente from "./views/CuentaCliente";
import {
    cerrarSesion,
    verificarSesionRemota
} from "./services/authSession";

const Dashboard = lazy(() => import("./views/Dashboard"));

const RutaProtegida = ({ children, tipo }) => {
    const [verificando, setVerificando] = useState(true);
    const [sesionValida, setSesionValida] = useState(false);

    useEffect(() => {
        let activa = true;

        verificarSesionRemota()
            .then((sesion) => {
                if (activa) {
                    const roles = sesion?.roles || [];
                    const usuario = sesion?.usuario;
                    const esCliente = typeof usuario?.es_cliente === "boolean"
                        ? usuario.es_cliente
                        : Boolean(usuario?.id_cliente);
                    setSesionValida(tipo === "cliente"
                        ? esCliente && roles.length === 0
                        : roles.length > 0 && !esCliente);
                }
            })
            .catch((error) => {
                console.error("No se pudo verificar la sesión:", error);
                cerrarSesion();
                if (activa) {
                    setSesionValida(false);
                }
            })
            .finally(() => {
                if (activa) {
                    setVerificando(false);
                }
            });

        return () => {
            activa = false;
        };
    }, [tipo]);

    if (verificando) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-100">
                <p role="status" className="text-sm text-slate-600">
                    Verificando sesión...
                </p>
            </main>
        );
    }

    if (sesionValida) return children;
    return <Navigate to={tipo === "cliente" ? "/login" : "/"} replace />;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>

                <Route path="/" element={<PortalPublico />} />

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/registro"
                    element={<RegistroCliente />}
                />

                <Route
                    path="/mi-cuenta"
                    element={
                        <RutaProtegida tipo="cliente">
                            <CuentaCliente />
                        </RutaProtegida>
                    }
                />

                <Route
                    path="/dashboard"
                    element={
                        <Suspense
                            fallback={
                                <main className="flex min-h-screen items-center justify-center bg-slate-100">
                                    <p role="status" className="text-sm text-slate-600">
                                        Cargando sistema...
                                    </p>
                                </main>
                            }
                        >
                            <RutaProtegida tipo="personal">
                                <Dashboard />
                            </RutaProtegida>
                        </Suspense>
                    }
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;