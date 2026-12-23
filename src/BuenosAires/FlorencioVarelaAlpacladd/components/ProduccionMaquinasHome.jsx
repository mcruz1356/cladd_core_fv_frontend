import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PrecisionManufacturingIcon from "@mui/icons-material/PrecisionManufacturing";
import { colors, shadows, typography } from "../../../styles/alpacladdFvDesignTokens";
import { nombreMaquina } from "./nombresMaquinas";

const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const formatMetros = (value) => {
  const n = Math.round(Number(value) || 0);
  return `${n.toLocaleString("es-AR")} m`;
};

const formatFecha = (ymd) => {
  if (!ymd) return "";
  const [y, m, d] = String(ymd).split("-");
  if (!y || !m || !d) return ymd;
  return `${d}/${m}/${y}`;
};

const formatMes = (ym) => {
  if (!ym) return "";
  const [y, m] = String(ym).split("-");
  const nombre = MESES[Number(m) - 1];
  return nombre ? `${nombre} ${y}` : ym;
};

function TarjetaProduccion({ maquina, fechaDia, fechaMes, onReporte }) {
  const [verDia, setVerDia] = useState(true);
  const total = verDia ? maquina.metros : maquina.mesMetros;

  return (
    <Card
      sx={{
        p: 1.2,
        backgroundColor: "#ffffff",
        border: "1px solid #dbe6f3",
        borderRadius: "14px",
        boxShadow: "0 8px 22px rgba(18, 64, 120, 0.12)",
        boxSizing: "border-box",
        textAlign: "center",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Box display="flex" alignItems="center" justifyContent="space-between" p={1}>
        <Typography
          sx={{
            fontFamily: "Poppins",
            fontSize: { xs: "0.78rem", md: "0.86rem" },
            fontWeight: 700,
            color: "#1A4862",
            lineHeight: 1.25,
            pr: 0.5,
          }}
        >
          {nombreMaquina(maquina.maquina)}
        </Typography>
        <PrecisionManufacturingIcon sx={{ color: "#1A4862", fontSize: "1rem" }} />
      </Box>
      <Divider variant="middle" flexItem sx={{ backgroundColor: "#1A4862", opacity: 0.25 }} />
      <Grid
        container
        p={1}
        columnSpacing={1}
        rowSpacing={1}
        alignItems="center"
        justifyContent="center"
        sx={{ flexGrow: 1 }}
      >
        <Grid item xs={12}>
          <Typography
            sx={{
              fontFamily: "Poppins",
              fontSize: { xs: "1.8rem", md: "2rem" },
              fontWeight: 700,
              color: "#1A4862",
            }}
          >
            {formatMetros(total)}
          </Typography>
          <Typography
            sx={{
              fontFamily: typography.fontFamily,
              fontSize: "0.78rem",
              fontWeight: 600,
              color: colors.textMuted,
              mt: 0.3,
            }}
          >
            {maquina.proceso}
          </Typography>
        </Grid>
        <Grid
          item
          xs={12}
          sx={{ display: "flex", justifyContent: "center", gap: 1, flexWrap: "wrap", mt: 1 }}
        >
          <Button
            variant="contained"
            size="small"
            onClick={() => onReporte(maquina.maquina, verDia ? "dia" : "mes")}
            sx={{
              backgroundColor: "#1A4862",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: { xs: "0.62rem", md: "0.68rem" },
              "&:hover": { backgroundColor: "#15394f" },
            }}
          >
            Reporte
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => setVerDia(true)}
            sx={{
              backgroundColor: verDia ? "#f1f7fc" : "#1A4862",
              color: verDia ? "#1A4862" : "#ffffff",
              borderColor: "#1A4862",
              fontWeight: 700,
              fontSize: { xs: "0.62rem", md: "0.68rem" },
              "&:hover": {
                backgroundColor: verDia ? "#e6f1fa" : "#15394f",
                borderColor: "#1A4862",
              },
            }}
          >
            Día
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => setVerDia(false)}
            sx={{
              backgroundColor: !verDia ? "#f1f7fc" : "#1A4862",
              color: !verDia ? "#1A4862" : "#ffffff",
              borderColor: "#1A4862",
              fontWeight: 700,
              fontSize: { xs: "0.62rem", md: "0.68rem" },
              "&:hover": {
                backgroundColor: !verDia ? "#e6f1fa" : "#15394f",
                borderColor: "#1A4862",
              },
            }}
          >
            Mes
          </Button>
        </Grid>
      </Grid>
      <Divider variant="middle" flexItem sx={{ backgroundColor: "#1A4862", opacity: 0.25 }} />
      <Typography
        sx={{
          fontFamily: "Poppins",
          fontSize: { xs: "0.7rem", md: "0.8rem" },
          fontWeight: 500,
          mt: 1,
          color: "#1A4862",
        }}
      >
        {verDia ? fechaDia : fechaMes}
      </Typography>
    </Card>
  );
}

function DetalleReporte({ maquina, periodo, onBack }) {
  const ordenes = periodo === "mes" ? maquina.mesOrdenes || [] : maquina.ordenes || [];
  const metros = periodo === "mes" ? maquina.mesMetros : maquina.metros;
  const lotes = periodo === "mes" ? maquina.mesLotes : maquina.lotes;

  return (
    <Box sx={{ px: { xs: 1, md: 1.5 }, pb: 2 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={onBack}
        sx={{
          textTransform: "none",
          fontFamily: typography.fontFamily,
          fontWeight: 700,
          color: colors.brand,
          mb: 1,
        }}
      >
        Volver a producción
      </Button>
      <Typography
        sx={{
          fontFamily: typography.fontFamily,
          fontWeight: 800,
          color: colors.brand,
          textAlign: "center",
          fontSize: { xs: "1.2rem", md: "1.45rem" },
        }}
      >
        {nombreMaquina(maquina.maquina)}
      </Typography>
      <Typography
        sx={{
          fontFamily: typography.fontFamily,
          color: colors.textMuted,
          fontWeight: 600,
          textAlign: "center",
          mb: 1.5,
        }}
      >
        {periodo === "mes" ? "Mes" : "Día anterior"} · {lotes} lotes · {formatMetros(metros)}
      </Typography>

      {ordenes.length === 0 ? (
        <Paper sx={{ p: 3, borderRadius: "14px", textAlign: "center" }}>
          <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted }}>
            No hubo producción confirmada en este período.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={1.5}>
          {ordenes.map((orden) => (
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
                    <Box
                      key={`${orden.orden}-${rollo.rollo}`}
                      sx={{
                        bgcolor: "#eef6f1",
                        color: colors.brand,
                        border: "1px solid #cfe3d6",
                        borderRadius: "10px",
                        px: 1,
                        py: 0.85,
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
                      <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.72rem", mt: 0.35 }}>
                        {formatMetros(rollo.metros)}
                      </Typography>
                    </Box>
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

export default function ProduccionMaquinasHome({ data, loading, error }) {
  const [detalle, setDetalle] = useState(null);

  const maquinaDetalle = useMemo(
    () => (data?.maquinas || []).find((m) => m.maquina === detalle?.maquina),
    [data, detalle]
  );

  if (loading && !data) {
    return (
      <Box sx={{ py: 8, display: "flex", justifyContent: "center" }}>
        <CircularProgress sx={{ color: colors.brand }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Paper sx={{ m: 2, p: 3, borderRadius: "14px" }}>
        <Typography sx={{ fontFamily: typography.fontFamily, color: "#8d2f2f", fontWeight: 700 }}>
          No se pudo cargar la producción.
        </Typography>
      </Paper>
    );
  }

  if (maquinaDetalle && detalle) {
    return (
      <DetalleReporte
        maquina={maquinaDetalle}
        periodo={detalle.periodo}
        onBack={() => setDetalle(null)}
      />
    );
  }

  return (
    <Box sx={{ px: { xs: 2, md: 3.5 }, pt: 1.5, pb: 3 }}>
      <Typography
        sx={{
          fontFamily: typography.fontFamily,
          fontWeight: 800,
          color: colors.brand,
          textAlign: "center",
          mb: 2.2,
          letterSpacing: "0.03em",
        }}
      >
        PRODUCCIÓN POR MÁQUINA
      </Typography>
      <Grid
        container
        columnSpacing={{ xs: 2, sm: 2.4, md: 3 }}
        rowSpacing={{ xs: 2.2, sm: 2.6, md: 3.2 }}
      >
        {(data?.maquinas || []).map((maquina) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={maquina.maquina}>
            <TarjetaProduccion
              maquina={maquina}
              fechaDia={formatFecha(data?.dia)}
              fechaMes={formatMes(data?.mes)}
              onReporte={(codigo, periodo) => setDetalle({ maquina: codigo, periodo })}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
