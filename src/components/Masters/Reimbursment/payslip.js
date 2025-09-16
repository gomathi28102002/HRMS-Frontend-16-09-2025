import React, { useState, useEffect } from "react";
import {
  Grid,
  Button,
  IconButton,
  Box,
  CircularProgress,
  Typography,
  AppBar, Toolbar,
  Select,
  Paper,
  MenuItem,
} from "@mui/material";
import Sidenav from "../../Home Page/Sidenav";
import Navbar from "../../Home Page/Navbar";

  const Payslip = () => {


  return (
    <Grid container sx={{ backgroundColor: "#f5f5f5" }}>
      <Navbar />
      <Grid item xs={12} sx={{ display: "flex" }}>
        <Sidenav />
        <Grid
          item
          xs={12}
          sm={10}
          md={9}
          lg={11}
          xl={7}
          sx={{ margin: "100px 50px 50px 50px" }}
        >
            </Grid>
      </Grid>
    </Grid>
  );
  }


export default Payslip;