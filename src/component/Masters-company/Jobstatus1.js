import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Grid,
  Button,
  Typography,
  Box,
  IconButton,
  AppBar,
  Toolbar,
} from "@mui/material";
import { AgGridReact } from "ag-grid-react";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-alpine.css";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DoneOutlineIcon from "@mui/icons-material/DoneOutline";
import { toast } from 'react-toastify';
import { postRequest } from "../../serverconfiguration/requestcomp";
import { ServerConfig } from "../../serverconfiguration/serverconfig";
import { REPORTS, SAVE } from "../../serverconfiguration/controllers";
import Navbar from "../Home Page-comapny/Navbar1";
import Sidenav from "../Home Page-comapny/Sidenav1";

const JobStatusFormMaster1 = () => {
  const [company, setCompany] = useState([]);
  const [branch, setBranch] = useState([]);
  const [gridData, setGridData] = useState([]);
  const [originalData, setOriginalData] = useState([]);
  const [modifiedRows, setModifiedRows] = useState({});
  const [pnCompanyId, setPnCompanyId] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [gridHeight] = useState(400);
  const [isloggedin] = useState(sessionStorage.getItem('user'));

  // Utility to map char to label
  const getStatusLabel = (char) => {
    switch (char) {
      case "A":
        return "Active";
      case "I":
        return "Inactive";
      case "P":
        return "Pending";
      default:
        return "";
    }
  };

  // Utility to map label to char
  const getStatusChar = (label) => {
    switch (label) {
      case "Active":
        return "A";
      case "Inactive":
        return "I";
      case "Pending":
        return "P";
      default:
        return "";
    }
  };

  const fetchCompanyData = async () => {
    const companyData = await postRequest(ServerConfig.url, REPORTS, {
      query: `SELECT * FROM paym_Company WHERE company_user_id = '${isloggedin}'`,
    });
    setCompany(companyData.data);
    if (companyData.data.length > 0) {
      setPnCompanyId(companyData.data[0].pn_CompanyID);
      setCompanyName(companyData.data[0].CompanyName);
    }
  };

  const fetchBranchData = async () => {
    if (pnCompanyId) {
      const branchData = await postRequest(ServerConfig.url, REPORTS, {
        query: `SELECT * FROM paym_branch WHERE pn_CompanyID = '${pnCompanyId}'`,
      });
      setBranch(branchData.data);
    }
  };

  const fetchJobStatusData = async () => {
    if (pnCompanyId) {
      const jobStatusData = await postRequest(ServerConfig.url, REPORTS, {
        query: `SELECT [pn_CompanyID], [BranchID], [pn_JobStatusID], [v_JobStatusName], [status] FROM [dbo].[paym_JobStatus] WHERE pn_CompanyID = '${pnCompanyId}'`,
      });
      const formattedData = jobStatusData.data.map((item) => ({
        pnCompanyId: item.pn_CompanyID,
        BranchID: item.BranchID,
        pn_JobStatusID: item.pn_JobStatusID,
        v_JobStatusName: item.v_JobStatusName,
        status: getStatusLabel(item.status),
      }));
      setGridData(formattedData || []);
      setOriginalData(JSON.parse(JSON.stringify(formattedData)) || []);
      setModifiedRows({});
    }
  };

  const fetchAllData = async () => {
    await fetchCompanyData();
    await fetchBranchData();
    await fetchJobStatusData();
  };

  useEffect(() => {
    fetchAllData();
  }, [pnCompanyId]);

  const isRowModified = useCallback((rowData) => {
    if (rowData.isNew) return false;
    
    const originalRow = originalData.find(
      (item) => item.pn_JobStatusID === rowData.pn_JobStatusID
    );
    
    if (!originalRow) return false;
    
    return (
      String(originalRow.BranchID) !== String(rowData.BranchID) ||
      String(originalRow.v_JobStatusName) !== String(rowData.v_JobStatusName) ||
      String(originalRow.status) !== String(rowData.status)
    );
  }, [originalData]);

  const handleCellValueChanged = useCallback((params) => {
    const rowData = params.data;
    
    if (!rowData.isNew) {
      const modified = isRowModified(rowData);
      setModifiedRows(prev => ({
        ...prev,
        [rowData.pn_JobStatusID]: modified
      }));
    }
    
    params.api.refreshCells({ rowNodes: [params.node], force: true });
  }, [isRowModified]);

  const handleAddRow = () => {
    const lastRow = gridData[gridData.length - 1];
    if (lastRow && (!lastRow.BranchID || !lastRow.v_JobStatusName || !lastRow.status)) {
       toast.dismiss();

      toast.warning("Please fill all fields in the current row before adding a new one.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    const newRow = {
      pnCompanyId,
      BranchID: "",
      v_JobStatusName: "",
      status: "",
      isNew: true,
    };
    setGridData(prev => [...prev, newRow]);
  };

  const handleSaveAll = async () => {
    try {
       toast.dismiss();

      const newRows = gridData.filter(row => row.isNew);
      if (newRows.length === 0) {
        toast.error("No new data to save", { position: "top-center", autoClose: 1000 });
        return;
      }

      for (const row of newRows) {
        if (!row.BranchID || !row.v_JobStatusName || !row.status) {
          toast.error("Please fill all fields for new rows before saving.", {
            position: "top-center",
            autoClose: 1000,
          });
          return;
        }
      }

      const queries = newRows.map(row => {
        const statusChar = getStatusChar(row.status);
        return `INSERT INTO paym_JobStatus (pn_CompanyID, BranchID, v_JobStatusName, status) 
                VALUES ('${row.pnCompanyId}', '${row.BranchID}', '${row.v_JobStatusName}', '${statusChar}')`;
      });

      await Promise.all(queries.map(query => 
        postRequest(ServerConfig.url, SAVE, { query })
      ));

      toast.success("Data saved successfully", { position: "top-center", autoClose: 1000 });
      await fetchAllData();
    } catch (error) {
      toast.error("Failed to save data", { position: "top-center", autoClose: 1000 });
    }
  };

  const handleUpdateRow = async (rowData) => {
    try {
       toast.dismiss();
      const statusChar = getStatusChar(rowData.status);
      const query = `UPDATE paym_JobStatus 
                    SET BranchID = '${rowData.BranchID}', 
                        v_JobStatusName = '${rowData.v_JobStatusName}', 
                        status = '${statusChar}' 
                    WHERE pn_JobStatusID = '${rowData.pn_JobStatusID}'`;
      
      await postRequest(ServerConfig.url, SAVE, { query });
      
      setModifiedRows(prev => {
        const newModified = {...prev};
        delete newModified[rowData.pn_JobStatusID];
        return newModified;
      });
      
      toast.success("Data updated successfully", { position: "top-center", autoClose: 1000 });
      await fetchAllData();
    } catch (error) {
      toast.error("Failed to update data", { position: "top-center", autoClose: 1000 });
    }
  };

  const handleDeleteRow = (rowData) => {
    toast.dismiss();

    toast.info(
      <div style={{ textAlign: 'center' }}>
        Are you sure you want to delete this job status?
        <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', gap: '8px' }}>
          <Button 
            variant="contained" 
            size="small"
            color="error"
            onClick={async () => {
              toast.dismiss();
              await executeDelete(rowData);
            }}
            style={{ minWidth: '80px' }}
          >
            Delete
          </Button>
          <Button 
            variant="outlined" 
            size="small"
            onClick={() => toast.dismiss()}
            style={{ minWidth: '80px' }}
          >
            Cancel
          </Button>
        </div>
      </div>,
      {
        position: "top-center",
        autoClose: false,
        closeOnClick: false,
        draggable: false,
        toastId: "delete-confirmation",
      }
    );
  };

  const executeDelete = async (rowData) => {
    try {
      if (!rowData.pn_JobStatusID) {
        // It's a new row not saved yet, just remove locally
        setGridData(prev => prev.filter(r => r !== rowData));
        return;
      }

      const query = `DELETE FROM [dbo].[paym_JobStatus] WHERE [pn_JobStatusID] = '${rowData.pn_JobStatusID}'`;
      await postRequest(ServerConfig.url, SAVE, { query });

      toast.error("Data deleted successfully", {
        position: "top-center",
        autoClose: 1000,
      });

      await fetchAllData();
    } catch (error) {
      toast.error("Failed to delete job status", {
        position: "top-center",
        autoClose: 1000,
      });
    }
  };

  const columnDefs = useMemo(() => [
    {
      headerName: "BRANCH NAME",
      field: "BranchID",
      cellStyle: { textAlign: "left" },
      editable: true,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: branch.map(b => b.BranchName) },
      valueGetter: params => {
        const branchItem = branch.find(b => b.pn_BranchID === params.data.BranchID);
        return branchItem?.BranchName || "";
      },
      valueSetter: params => {
        const selectedBranch = branch.find(b => b.BranchName === params.newValue);
        if (selectedBranch) {
          params.data.BranchID = selectedBranch.pn_BranchID;
          return true;
        }
        return false;
      },
      minWidth: 150,
      flex: 2,
    },
    {
      headerName: "JOB STATUS NAME",
      field: "v_JobStatusName",
      cellStyle: { textAlign: "left" },
      editable: true,
      minWidth: 120,
      flex: 2,
    },
    {
      headerName: "STATUS",
      field: "status",
      cellStyle: { textAlign: "left" },
      editable: true,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: ["Active", "Inactive", "Pending"] },
      minWidth: 130,
      flex: 1,
    },
    {
      headerName: "ACTION",
      cellRenderer: params => (
        <div>
          <IconButton
            onClick={() => handleUpdateRow(params.data)}
            color="success"
            size="small"
            disabled={!modifiedRows[params.data.pn_JobStatusID]}
          >
            <DoneOutlineIcon />
          </IconButton>
          <IconButton
            onClick={() => handleDeleteRow(params.data)}
            color="error"
            size="small"
          >
            <DeleteOutlineIcon />
          </IconButton>
        </div>
      ),
      minWidth: 120,
      flex: 1,
    },
  ], [branch, modifiedRows, handleUpdateRow, handleDeleteRow]);

  return (
    <Grid container style={{ backgroundColor: "#f5f5f5" }}>
      <Navbar />
      <Grid item xs={12} sx={{ display: "flex" }}>
        <Sidenav />
        <Grid item xs={12} sm={10} md={8} lg={7} sx={{ 
          padding: { xs: "20px", sm: "40px" }, 
          overflowY: "auto", 
          margin: '0 auto',
          width: '100%',
          maxWidth: 900,
          boxSizing: 'border-box',
        }}>
          <AppBar position="static" sx={{ width: '100%', marginTop: "70px", minHeight: "60px" }}>
            <Toolbar sx={{ justifyContent: 'left', height: '100%' }}>
              <Typography
                variant="h5"
                gutterBottom
                sx={{ textAlign: 'left', fontWeight: 'bold', color: 'white', lineHeight: '60px' }}
              >
                JOB STATUS
              </Typography>
            </Toolbar>
          </AppBar>

          <div className="ag-theme-alpine" style={{ height: gridHeight, width: "100%" }}>
            <AgGridReact
              rowData={gridData}
              columnDefs={columnDefs}
              defaultColDef={{
                flex: 1,
                minWidth: 100,
                resizable: true,
              }}
              onCellValueChanged={handleCellValueChanged}
              animateRows={true}
              pagination={true}
              paginationPageSize={10}
              getRowStyle={params => ({
                backgroundColor: params.node.rowIndex % 2 === 0 ? "#cde3f2" : "#ffffff"
              })}
            />
          </div>

          <Box mt={2} display="flex" flexDirection={{ xs: 'column', sm: 'row' }} justifyContent="flex-end">
            <Button variant="contained" onClick={handleAddRow} sx={{ mb: { xs: 1, sm: 0 }, mr: { sm: 1 } }}>
              Add Job Status
            </Button>
            <Button variant="contained" color="primary" onClick={handleSaveAll}>
              Save All
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Grid>
  );
};

export default JobStatusFormMaster1;