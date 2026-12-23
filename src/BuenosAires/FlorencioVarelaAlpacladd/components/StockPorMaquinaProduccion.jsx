import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  Paper,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import StraightenIcon from "@mui/icons-material/Straighten";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import { colors, shadows, typography } from "../../../styles/alpacladdFvDesignTokens";
import { getProduccionDiaAnteriorMaquina } from "../API/APIFunctions";
import { nombreMaquina } from "./nombresMaquinas";

const formatMetros = (value) => {
  const n = Math.round(Number(value) || 0);
  return `${n.toLocaleString("es-AR")} m`;
};

const formatFechaHora = (value) => {
  if (!value) return "";
  const [fecha, hora] = String(value).split(" ");
  const [y, m, d] = (fecha || "").split("-");
  if (!y || !m || !d) return value;
  return `${d}/${m}/${y} ${(hora || "").slice(0, 5)}`;
};

const botonVistaSx = {
  textTransform: "none",
  fontFamily: typography.fontFamily,
  fontWeight: 700,
  borderRadius: "10px",
  px: 2,
  py: 0.9,
  background: "linear-gradient(145deg, #2c4356, #1e2c3a)",
  boxShadow: "none",
  "&:hover": { background: "#1A4862" },
};

const PROCESO_ACCENT = {
  Preparación: "#1A4862",
  Teñido: "#1f6f8b",
  "Terminación - Rama": "#2d5f7a",
  "Terminación - Sanfor": "#3d6d82",
};

const ESTILOS_PARPADEO = `
  @keyframes parpadeoRollo {
    0%, 100% {
      background-color: #f5c518;
      box-shadow: 0 0 0 0 rgba(245, 197, 24, 0.7);
      opacity: 1;
    }
    50% {
      background-color: #ffe56a;
      box-shadow: 0 0 12px 3px rgba(245, 197, 24, 0.85);
      opacity: 0.28;
    }
  }
`;

function Leyenda() {
  const items = [
    { label: "En proceso", bg: "#f5c518", color: "#1f2933" },
    { label: "Pendiente", bg: "#f4f7fb", color: "#1A4862", border: "1px solid #d5e0ea" },
    { label: "Finalizado", bg: "#8b98a5", color: "#fff" },
  ];
  return (
    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "center" }}>
      {items.map((item) => (
        <Chip
          key={item.label}
          size="small"
          label={item.label}
          sx={{
            bgcolor: item.bg,
            color: item.color,
            border: item.border || "none",
            fontFamily: typography.fontFamily,
            fontWeight: 600,
            ...(item.label === "En proceso"
              ? { animation: "parpadeoRollo 2.6s ease-in-out infinite" }
              : {}),
          }}
        />
      ))}
    </Box>
  );
}

function RolloChip({ rollo }) {
  const estilos = {
    "en-proceso": {
      bgcolor: "#f5c518",
      color: "#1f2933",
      border: "1px solid #e0b000",
      animation: "parpadeoRollo 2.6s ease-in-out infinite",
    },
    pendiente: {
      bgcolor: "#f7fafc",
      color: colors.brand,
      border: "1px solid #d5e0ea",
    },
    finalizado: {
      bgcolor: "#8b98a5",
      color: "#fff",
      border: "1px solid #7b8792",
      opacity: 0.78,
    },
  };
  const sx = estilos[rollo.estado] || estilos.pendiente;

  return (
    <Box
      sx={{
        ...sx,
        borderRadius: "10px",
        px: 1,
        py: 0.85,
        minHeight: 62,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 0.5 }}>
        <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, fontSize: "0.78rem" }}>
          {rollo.secuencia}
        </Typography>
        <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, fontSize: "0.78rem" }}>
          {rollo.rollo}
        </Typography>
      </Box>
      <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", mt: 0.35, opacity: 0.9 }}>
        {formatMetros(rollo.metros)}
      </Typography>
    </Box>
  );
}

function DetalleMaquina({ maquina, onBack }) {
  return (
    <Box sx={{ px: { xs: 1, md: 1.5 }, pb: 2 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          gap: 1.25,
          flexDirection: { xs: "column", sm: "row" },
          mb: 1.5,
        }}
      >
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          sx={{
            alignSelf: { xs: "flex-start", sm: "center" },
            textTransform: "none",
            fontFamily: typography.fontFamily,
            fontWeight: 700,
            color: colors.brand,
          }}
        >
          Volver a máquinas
        </Button>
        <Box sx={{ textAlign: { xs: "left", sm: "center" }, flex: 1 }}>
          <Typography
            sx={{
              fontFamily: typography.fontFamily,
              fontWeight: 800,
              color: colors.brand,
              fontSize: { xs: "1.25rem", md: "1.55rem" },
            }}
          >
            {nombreMaquina(maquina.maquina)}
          </Typography>
          <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted, fontWeight: 600 }}>
            {maquina.proceso} · {maquina.lotes} lotes · {formatMetros(maquina.metros)}
          </Typography>
        </Box>
        <Leyenda />
      </Box>

      {maquina.ordenes.length === 0 ? (
        <Paper sx={{ p: 3, borderRadius: "14px", textAlign: "center" }}>
          <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted }}>
            No hay stock pendiente en esta máquina.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={1.5}>
          {maquina.ordenes.map((orden) => (
            <Grid item xs={12} md={6} xl={4} key={`${maquina.maquina}-${orden.orden}`}>
              <Paper
                elevation={0}
                sx={{
                  borderRadius: "16px",
                  overflow: "hidden",
                  border: `1px solid ${colors.borderCard}`,
                  boxShadow: shadows.dashboard,
                  height: "100%",
                }}
              >
                <Box
                  sx={{
                    background: "linear-gradient(180deg, #1A4862 0%, #163f55 100%)",
                    color: "#fff",
                    px: 1.6,
                    py: 1.2,
                  }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
                    <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700 }}>
                      Orden {orden.orden}
                    </Typography>
                    <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700 }}>
                      {orden.articulo}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontFamily: typography.fontFamily,
                      textAlign: "center",
                      mt: 0.6,
                      fontWeight: 600,
                      opacity: 0.95,
                    }}
                  >
                    Pendientes: {formatMetros(orden.pendientes)}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.25,
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 1,
                  }}
                >
                  {orden.rollos.map((rollo) => (
                    <RolloChip key={`${orden.orden}-${rollo.rollo}`} rollo={rollo} />
                  ))}
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

function RolloProducidoChip({ rollo }) {
  return (
    <Box
      sx={{
        bgcolor: "#eef6f1",
        color: colors.brand,
        border: "1px solid #cfe3d6",
        borderRadius: "10px",
        px: 1,
        py: 0.85,
        minHeight: 62,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 0.5 }}>
        <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, fontSize: "0.78rem" }}>
          {rollo.secuencia}
        </Typography>
        <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, fontSize: "0.78rem" }}>
          {rollo.rollo}
        </Typography>
      </Box>
      <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", mt: 0.35, opacity: 0.9 }}>
        {formatMetros(rollo.metros)}
      </Typography>
    </Box>
  );
}

function DetalleProduccionMaquina({ maquina, onBack }) {
  return (
    <Box sx={{ px: { xs: 1, md: 1.5 }, pb: 2 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          gap: 1.25,
          flexDirection: { xs: "column", sm: "row" },
          mb: 1.5,
        }}
      >
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          sx={{
            alignSelf: { xs: "flex-start", sm: "center" },
            textTransform: "none",
            fontFamily: typography.fontFamily,
            fontWeight: 700,
            color: colors.brand,
          }}
        >
          Volver a máquinas
        </Button>
        <Box sx={{ textAlign: { xs: "left", sm: "center" }, flex: 1 }}>
          <Typography
            sx={{
              fontFamily: typography.fontFamily,
              fontWeight: 800,
              color: colors.brand,
              fontSize: { xs: "1.25rem", md: "1.55rem" },
            }}
          >
            {nombreMaquina(maquina.maquina)}
          </Typography>
          <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted, fontWeight: 600 }}>
            {maquina.proceso} · {maquina.lotes} lotes · {formatMetros(maquina.metros)}
          </Typography>
        </Box>
      </Box>

      {maquina.ordenes.length === 0 ? (
        <Paper sx={{ p: 3, borderRadius: "14px", textAlign: "center" }}>
          <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted }}>
            No hubo producción confirmada en este período.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={1.5}>
          {maquina.ordenes.map((orden) => (
            <Grid item xs={12} md={6} xl={4} key={`${maquina.maquina}-${orden.orden}`}>
              <Paper
                elevation={0}
                sx={{
                  borderRadius: "16px",
                  overflow: "hidden",
                  border: `1px solid ${colors.borderCard}`,
                  boxShadow: shadows.dashboard,
                  height: "100%",
                }}
              >
                <Box
                  sx={{
                    background: "linear-gradient(180deg, #1A4862 0%, #163f55 100%)",
                    color: "#fff",
                    px: 1.6,
                    py: 1.2,
                  }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
                    <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700 }}>
                      Orden {orden.orden}
                    </Typography>
                    <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700 }}>
                      {orden.articulo}
                    </Typography>
                  </Box>
                  <Typography
                    sx={{
                      fontFamily: typography.fontFamily,
                      textAlign: "center",
                      mt: 0.6,
                      fontWeight: 600,
                      opacity: 0.95,
                    }}
                  >
                    Producido: {formatMetros(orden.metros)}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.25,
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 1,
                  }}
                >
                  {orden.rollos.map((rollo) => (
                    <RolloProducidoChip key={`${orden.orden}-${rollo.rollo}`} rollo={rollo} />
                  ))}
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

export default function StockPorMaquinaProduccion({ data, loading, error }) {
  const [maquinaSel, setMaquinaSel] = useState(null);
  const [vista, setVista] = useState("stock");
  const [produccion, setProduccion] = useState(null);
  const [produccionLoading, setProduccionLoading] = useState(false);
  const [produccionError, setProduccionError] = useState(false);

  useEffect(() => {
    if (vista !== "produccion") return undefined;
    let activo = true;

    const cargar = async () => {
      setProduccionLoading(true);
      try {
        const respuesta = await getProduccionDiaAnteriorMaquina();
        if (!activo) return;
        if (!respuesta?.data?.maquinas) {
          setProduccionError(true);
          return;
        }
        setProduccion(respuesta.data);
        setProduccionError(false);
      } catch (err) {
        console.error("Error al cargar producción del día anterior:", err);
        if (activo) setProduccionError(true);
      } finally {
        if (activo) setProduccionLoading(false);
      }
    };

    cargar();
    return () => {
      activo = false;
    };
  }, [vista]);

  const grupos = useMemo(() => {
    const maquinas = data?.maquinas || [];
    const procesos = data?.procesos || [];
    return procesos.map((proceso) => ({
      proceso,
      maquinas: maquinas.filter((m) => m.proceso === proceso),
    }));
  }, [data]);

  const maquinaActual = (data?.maquinas || []).find((m) => m.maquina === maquinaSel);
  const gruposProduccion = useMemo(() => {
    const maquinas = produccion?.maquinas || [];
    const procesos = produccion?.procesos || [];
    return procesos.map((proceso) => ({
      proceso,
      maquinas: maquinas.filter((m) => m.proceso === proceso),
    }));
  }, [produccion]);
  const maquinaProduccion = (produccion?.maquinas || []).find((m) => m.maquina === maquinaSel);

  const cambiarVista = (siguiente) => {
    setMaquinaSel(null);
    setVista(siguiente);
  };

  let contenido;
  if (vista === "produccion") {
    if (produccionLoading && !produccion) {
      contenido = (
        <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
          <CircularProgress sx={{ color: colors.brand }} />
        </Box>
      );
    } else if (produccionError) {
      contenido = (
        <Paper sx={{ m: 2, p: 3, borderRadius: "14px" }}>
          <Typography sx={{ fontFamily: typography.fontFamily, color: "#8d2f2f", fontWeight: 700 }}>
            No se pudo cargar la producción del día anterior.
          </Typography>
        </Paper>
      );
    } else if (maquinaProduccion) {
      contenido = (
        <DetalleProduccionMaquina maquina={maquinaProduccion} onBack={() => setMaquinaSel(null)} />
      );
    } else {
      contenido = (
        <Box sx={{ px: { xs: 1, md: 1.5 }, pb: 2 }}>
          <Box sx={{ textAlign: "center", mb: 2 }}>
            <Typography
              sx={{
                fontFamily: typography.fontFamily,
                fontWeight: 800,
                color: colors.brand,
                letterSpacing: "0.04em",
                fontSize: { xs: "1.05rem", md: "1.35rem" },
              }}
            >
              PRODUCCIÓN DEL DÍA ANTERIOR
            </Typography>
            <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted, fontWeight: 600, mt: 0.4 }}>
              Metros confirmados desde {formatFechaHora(produccion?.desde)} hasta {formatFechaHora(produccion?.hasta)}
            </Typography>
          </Box>

          <Grid container spacing={1.5}>
            {gruposProduccion.map((grupo) => (
              <Grid item xs={12} md={6} lg={3} key={grupo.proceso}>
                <Paper
                  elevation={0}
                  sx={{
                    height: "100%",
                    borderRadius: "16px",
                    border: `1px solid ${colors.borderCard}`,
                    boxShadow: shadows.dashboard,
                    overflow: "hidden",
                    bgcolor: "#fff",
                  }}
                >
                  <Box
                    sx={{
                      px: 1.5,
                      py: 1.1,
                      background: `linear-gradient(180deg, ${PROCESO_ACCENT[grupo.proceso] || colors.brand} 0%, #163f55 100%)`,
                    }}
                  >
                    <Typography
                      sx={{
                        fontFamily: typography.fontFamily,
                        fontWeight: 700,
                        color: "#fff",
                        textAlign: "center",
                        letterSpacing: "0.03em",
                      }}
                    >
                      {grupo.proceso}
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1.25, display: "flex", flexDirection: "column", gap: 1.15 }}>
                    {grupo.maquinas.map((maq) => (
                      <Paper
                        key={maq.maquina}
                        elevation={0}
                        sx={{
                          p: 1.35,
                          borderRadius: "14px",
                          border: "1px solid #e4edf4",
                          bgcolor: "#f8fbfd",
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.7, mb: 0.8 }}>
                          <PrecisionManufacturingIcon sx={{ color: colors.brand, fontSize: 20 }} />
                          <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 800, color: colors.brand, fontSize: { xs: "0.78rem", md: "0.88rem" }, lineHeight: 1.25, textAlign: "center" }}>
                            {nombreMaquina(maq.maquina)}
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", justifyContent: "space-around", mb: 1 }}>
                          <Box sx={{ textAlign: "center" }}>
                            <Inventory2OutlinedIcon sx={{ color: "#1f6f8b", fontSize: 18 }} />
                            <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, color: colors.textSlate }}>
                              {maq.lotes}
                            </Typography>
                            <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", color: colors.textMuted }}>
                              Lotes
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: "center" }}>
                            <StraightenIcon sx={{ color: "#2e7d4f", fontSize: 18 }} />
                            <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, color: colors.textSlate }}>
                              {formatMetros(maq.metros)}
                            </Typography>
                            <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", color: colors.textMuted }}>
                              Metros
                            </Typography>
                          </Box>
                        </Box>
                        <Button
                          fullWidth
                          variant="contained"
                          onClick={() => setMaquinaSel(maq.maquina)}
                          sx={{
                            textTransform: "none",
                            fontFamily: typography.fontFamily,
                            fontWeight: 700,
                            borderRadius: "10px",
                            background: "linear-gradient(145deg, #2c4356, #1e2c3a)",
                            boxShadow: "none",
                            "&:hover": { background: "#1A4862" },
                          }}
                        >
                          Ver detalle
                        </Button>
                      </Paper>
                    ))}
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
      );
    }
  } else if (loading && !data) {
    contenido = (
      <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
        <CircularProgress sx={{ color: colors.brand }} />
      </Box>
    );
  } else if (error) {
    contenido = (
      <Paper sx={{ m: 2, p: 3, borderRadius: "14px" }}>
        <Typography sx={{ fontFamily: typography.fontFamily, color: "#8d2f2f", fontWeight: 700 }}>
          No se pudo cargar el stock por máquina.
        </Typography>
      </Paper>
    );
  } else if (maquinaActual) {
    contenido = <DetalleMaquina maquina={maquinaActual} onBack={() => setMaquinaSel(null)} />;
  } else {
    contenido = (
    <Box sx={{ px: { xs: 1, md: 1.5 }, pb: 2 }}>
      <Box sx={{ textAlign: "center", mb: 2 }}>
        <Typography
          sx={{
            fontFamily: typography.fontFamily,
            fontWeight: 800,
            color: colors.brand,
            letterSpacing: "0.04em",
            fontSize: { xs: "1.05rem", md: "1.35rem" },
          }}
        >
          STOCK ACTUAL POR MÁQUINA DE PRODUCCIÓN
        </Typography>
        <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted, fontWeight: 600, mt: 0.4 }}>
          Lotes y metros pendientes según lo confirmado por el operario en cada máquina
        </Typography>
      </Box>

      <Grid container spacing={1.5}>
        {grupos.map((grupo) => (
          <Grid item xs={12} md={6} lg={3} key={grupo.proceso}>
            <Paper
              elevation={0}
              sx={{
                height: "100%",
                borderRadius: "16px",
                border: `1px solid ${colors.borderCard}`,
                boxShadow: shadows.dashboard,
                overflow: "hidden",
                bgcolor: "#fff",
              }}
            >
              <Box
                sx={{
                  px: 1.5,
                  py: 1.1,
                  background: `linear-gradient(180deg, ${PROCESO_ACCENT[grupo.proceso] || colors.brand} 0%, #163f55 100%)`,
                }}
              >
                <Typography
                  sx={{
                    fontFamily: typography.fontFamily,
                    fontWeight: 700,
                    color: "#fff",
                    textAlign: "center",
                    letterSpacing: "0.03em",
                  }}
                >
                  {grupo.proceso}
                </Typography>
              </Box>
              <Box sx={{ p: 1.25, display: "flex", flexDirection: "column", gap: 1.15 }}>
                {grupo.maquinas.map((maq) => (
                  <Paper
                    key={maq.maquina}
                    elevation={0}
                    sx={{
                      p: 1.35,
                      borderRadius: "14px",
                      border: "1px solid #e4edf4",
                      bgcolor: "#f8fbfd",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.7, mb: 0.8 }}>
                      <PrecisionManufacturingIcon sx={{ color: colors.brand, fontSize: 20 }} />
                      <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 800, color: colors.brand, fontSize: { xs: "0.78rem", md: "0.88rem" }, lineHeight: 1.25, textAlign: "center" }}>
                        {nombreMaquina(maq.maquina)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", justifyContent: "space-around", mb: 1 }}>
                      <Box sx={{ textAlign: "center" }}>
                        <Inventory2OutlinedIcon sx={{ color: "#1f6f8b", fontSize: 18 }} />
                        <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, color: colors.textSlate }}>
                          {maq.lotes}
                        </Typography>
                        <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", color: colors.textMuted }}>
                          Lotes
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: "center" }}>
                        <StraightenIcon sx={{ color: "#2e7d4f", fontSize: 18 }} />
                        <Typography sx={{ fontFamily: typography.fontFamily, fontWeight: 700, color: colors.textSlate }}>
                          {formatMetros(maq.metros)}
                        </Typography>
                        <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", color: colors.textMuted }}>
                          Metros
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={() => setMaquinaSel(maq.maquina)}
                      sx={{
                        textTransform: "none",
                        fontFamily: typography.fontFamily,
                        fontWeight: 700,
                        borderRadius: "10px",
                        background: "linear-gradient(145deg, #2c4356, #1e2c3a)",
                        boxShadow: "none",
                        "&:hover": { background: "#1A4862" },
                      }}
                    >
                      Ver detalle
                    </Button>
                  </Paper>
                ))}
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
    );
  }

  return (
    <>
      <style>{ESTILOS_PARPADEO}</style>
      {contenido}
    </>
  );
}
