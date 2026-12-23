import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import CancelIcon from "@mui/icons-material/Cancel";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import InfoIcon from "@mui/icons-material/Info";
import RemoveCircleOutlineIcon from "@mui/icons-material/RemoveCircleOutline";
import CardAlpa from "../../../../components/Plantilla/CardAlpa";
import { colors, typography } from "../../../../styles/alpacladdFvDesignTokens";
import { putDescontarRolloDeposito, getBuscarRolloDeposito } from "../../API/APIFunctions";
import {
  dangerBtnSx,
  dialogPaperSx,
  dialogTitleSx,
  fieldSx,
  primaryBtnSx,
} from "./rolloFormStyles";

function FormDescontarRollo() {
  const [mensaje, setMensaje] = useState("");
  const [openDialog, setopenDialog] = useState(false);
  const [openError, setopenError] = useState(false);
  const [rollo, setRollo] = useState("");
  const [secuencia, setSecuencia] = useState("");
  const [partida, setPartida] = useState("");
  const [articulo, setArticulo] = useState("");
  const [estado, setEstado] = useState("");
  const [peso, setPeso] = useState("");
  const [metros, setMetros] = useState("");
  const [fecha, setFecha] = useState("");
  const [telar, setTelar] = useState("");
  const [destino, setDestino] = useState("");
  const [rack, setRack] = useState("");
  const [mensajeAlerta, setMensajeAlerta] = useState("");
  const [habilitarWarning, setHabilitarWarning] = useState(false);
  const [encotroRollo, setEncontroRollo] = useState(false);

  async function toggleOpenErrorWithDelay() {
    setopenError(true);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    setopenError(false);
  }

  async function toggleOpenDialogWithDelay() {
    setopenDialog(true);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    setopenDialog(false);
  }

  async function handleRegistrar() {
    if (!encotroRollo) {
      setMensaje(`No se encontró el rollo ${rollo} en el stock`);
      toggleOpenErrorWithDelay();
      return;
    }

    try {
      let respuesta = await putDescontarRolloDeposito(rollo);

      if (respuesta.status >= 200 && respuesta.status < 300) {
        setMensaje(`Rollo ${rollo} descontado con éxito`);
        toggleOpenDialogWithDelay();
      } else {
        setMensaje("Conexión realizada pero con posibles problemas");
        toggleOpenErrorWithDelay();
      }
    } catch (error) {
      setMensaje("Error al intentar descontar el rollo");
      toggleOpenErrorWithDelay();
    }
  }

  const setData = (rollo) => {
    try {
      setSecuencia(rollo.secuencia_lr);
      setPartida(rollo.orden_lr);
      setEstado(rollo.estado);
      setArticulo(rollo.articulo);
      setPeso(rollo.kilos);
      setMetros(rollo.largo);
      setFecha(rollo.fecha_registro);
      setTelar(rollo.telar);
      setRack(rollo.numero_rack);
      setDestino(rollo.destino);
      if (rollo.estado === "Reservado") {
        setMensajeAlerta("Estás por enviar un rollo a producción, ¿Estás seguro?");
        setHabilitarWarning(true);
      }
      if (rollo.estado === "Stock") {
        setMensajeAlerta("El rollo no se encuentra reservado para ninguna orden de trabajo");
        setHabilitarWarning(true);
      }
      if (rollo.estado === "Produccion" || rollo.estado === "Calidad") {
        setMensajeAlerta("El rollo se encuentra acutalmente en producción");
        setHabilitarWarning(true);
      }
    } catch (error) {
      setMensaje("Error buscando rollo");
      toggleOpenErrorWithDelay();
    }
  };

  async function handleRollo(e) {
    setRollo(e.target.value);
    if (e.target.value.length !== 8) {
      setSecuencia("");
      setPartida("");
      setEstado("");
      setArticulo("");
      setPeso("");
      setMetros("");
      setFecha("");
      setTelar("");
      setDestino("");
      setRack("");
      setHabilitarWarning(false);
    }
    if (e.target.value.length === 8) {
      try {
        let respuesta = await getBuscarRolloDeposito(e.target.value);
        if (respuesta.data && Array.isArray(respuesta.data) && respuesta.data.length > 0) {
          setData(respuesta.data[0]);
          setEncontroRollo(true);
        } else {
          setHabilitarWarning(false);
          setEncontroRollo(false);
        }
      } catch (error) {
        console.error("Error buscando rollo:", error);
      }
    }
  }

  return (
    <>
      <Box
        sx={{
          display: "flex",
          width: { xs: "100%", md: "88%", lg: "78%" },
          justifyContent: "center",
          margin: "0 auto",
          px: 1,
          py: 1,
        }}
      >
        <CardAlpa sx={{ width: "100%", mt: 0 }}>
          <Grid container spacing={2} padding={2.5}>
            <Grid item xs={12}>
              <Typography sx={{ ...typography.cardTitle, mb: 0.5 }}>Descontar rollo</Typography>
              <Typography
                variant="body2"
                sx={{ fontFamily: typography.fontFamily, color: colors.textMuted }}
              >
                Ingresá el código de 8 dígitos para ver el rollo en stock y descontarlo.
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Rollo"
                value={rollo}
                id="Form-Rollo-Descontar"
                variant="outlined"
                type="number"
                onChange={handleRollo}
                autoFocus
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Artículo"
                value={articulo}
                id="Form-Articulo-Descontar"
                variant="outlined"
                onChange={(e) => setArticulo(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Estado"
                value={estado}
                id="Form-estado"
                variant="outlined"
                onChange={(e) => setEstado(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Secuencia"
                value={secuencia}
                id="Form-Secuencia-Descontar"
                variant="outlined"
                type="number"
                fullWidth
                sx={fieldSx}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Partida"
                value={partida}
                id="Form-Partida-Descontar"
                variant="outlined"
                onChange={(e) => setPartida(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Telar"
                value={telar}
                id="Form-Telar-Descontar"
                variant="outlined"
                type="number"
                onChange={(e) => setTelar(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Peso [Kg]"
                value={peso}
                id="Form-Peso-Descontar"
                variant="outlined"
                type="number"
                onChange={(e) => setPeso(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Largo [m]"
                value={metros}
                id="Form-Metros-Descontar"
                variant="outlined"
                type="number"
                onChange={(e) => setMetros(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Fecha tejido"
                value={fecha}
                id="Form-Fecha-Descontar"
                variant="outlined"
                onChange={(e) => setFecha(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                id="Form-Destino-Descontar"
                label="Destino"
                variant="outlined"
                select
                value={destino}
                onChange={(event) => setDestino(event.target.value)}
                fullWidth
                sx={fieldSx}
              >
                <MenuItem value="">
                  <em>Destino</em>
                </MenuItem>
                <MenuItem value="piso">Piso</MenuItem>
                <MenuItem value="deposito">Depósito</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="N° Rack"
                value={rack}
                id="Form-Rack-Descontar"
                variant="outlined"
                onChange={(e) => setRack(e.target.value)}
                disabled={destino !== "deposito"}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3} sx={{ display: "flex", alignItems: "stretch" }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<RemoveCircleOutlineIcon />}
                onClick={handleRegistrar}
                sx={encotroRollo ? dangerBtnSx : primaryBtnSx}
              >
                Descontar rollo
              </Button>
            </Grid>

            {habilitarWarning ? (
              <Grid item xs={12}>
                <Alert
                  icon={<InfoIcon fontSize="inherit" />}
                  severity="warning"
                  sx={{ fontFamily: typography.fontFamily, borderRadius: "10px" }}
                >
                  {mensajeAlerta}
                </Alert>
              </Grid>
            ) : null}
          </Grid>
        </CardAlpa>
      </Box>

      <Dialog open={openDialog} PaperProps={{ sx: dialogPaperSx }}>
        <DialogTitle sx={{ ...dialogTitleSx, background: "#01723a" }}>
          <TaskAltIcon />
          {mensaje}
        </DialogTitle>
      </Dialog>

      <Dialog open={openError} PaperProps={{ sx: dialogPaperSx }}>
        <DialogTitle sx={{ ...dialogTitleSx, background: "#8d2f2f" }}>
          <CancelIcon />
          {mensaje}
        </DialogTitle>
      </Dialog>
    </>
  );
}

export default FormDescontarRollo;
