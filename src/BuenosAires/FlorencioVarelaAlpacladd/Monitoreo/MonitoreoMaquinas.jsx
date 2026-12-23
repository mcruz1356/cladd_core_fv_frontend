import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import HeaderYFooter from "../../../components/Plantilla/HeaderYFooter";
import routes from "../routesFValpa";
import { getStockPorMaquina } from "../API/APIFunctions";
import StockPorMaquinaProduccion from "../components/StockPorMaquinaProduccion";

const MonitoreoMaquinas = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    document.title = "Stock por máquina de Producción";
  }, []);

  useEffect(() => {
    let activo = true;

    const cargarDatos = async () => {
      try {
        const respuesta = await getStockPorMaquina();
        if (!activo) return;
        if (!respuesta?.data?.maquinas) {
          setError(true);
          return;
        }
        setData(respuesta.data);
        setError(false);
      } catch (err) {
        console.error("Error al cargar stock por máquina:", err);
        if (activo) setError(true);
      } finally {
        if (activo) setLoading(false);
      }
    };

    cargarDatos();
    const intervalo = setInterval(cargarDatos, 60000);
    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, []);

  return (
    <HeaderYFooter titulo="ALPACLADD" routes={routes} color="alpacladd">
      <Box sx={{ width: "100%", pt: { xs: 1.5, md: 2 }, pb: 2 }}>
        <StockPorMaquinaProduccion data={data} loading={loading} error={error} />
      </Box>
    </HeaderYFooter>
  );
};

export default MonitoreoMaquinas;
