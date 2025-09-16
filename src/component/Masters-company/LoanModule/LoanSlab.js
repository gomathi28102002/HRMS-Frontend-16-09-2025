import React, { useState, useEffect } from "react";
import { DataGrid } from "@mui/x-data-grid";
import IconButton from "@mui/material/IconButton";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/Delete";
import Button from "@mui/material/Button";
import Navbar from "../../Home Page-comapny/Navbar1";
import Sidenav from "../../Home Page-comapny/Sidenav1";
import { Grid, TextField, Typography, useMediaQuery, useTheme, Box, MenuItem } from "@mui/material";
import { postRequest } from '../../../serverconfiguration/requestcomp';
import { ServerConfig } from '../../../serverconfiguration/serverconfig';
import { REPORTS, SAVE } from '../../../serverconfiguration/controllers';
import { useNavigate } from "react-router-dom";
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import EditIcon from "@mui/icons-material/Edit";
import { toast } from 'react-toastify';

const CTCSlabTable = () => {
  const [rows, setRows] = useState([]);
  const [companyID, setCompanyID] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [loans, setLoans] = useState([]);
  const [loanName, setLoanName] = useState("");
  const [branchID, setBranchID] = useState("");
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingRowId, setEditingRowId] = useState(null);

  const user = sessionStorage.getItem('user');
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  const handleDeleteRow = async (CTCSlabID) => {
    if (window.confirm('Are you sure you want to delete this row?')) {
      try {
        const response = await postRequest(ServerConfig.url, SAVE, {
          query: `
            DELETE FROM [dbo].[CTCSlab] 
            WHERE [CTCSlabID] = ${CTCSlabID}
          `,
        });
        if (response.status === 200) {
          const updatedRows = rows.filter((row) => row.CTCSlabID !== CTCSlabID);
          setRows(updatedRows);
        } else {
          console.error('Failed to delete row from the database');
        }
      } catch (error) {
        console.error('Error deleting row:', error);
      }
    }
  };

  const columns = [
    { field: "CTCSlabID", headerName: "CTC SLAB ID", width: 200, headerClassName: 'custom-header' },
    { field: "MinCTC", headerName: "MIN CTC", width: 200, editable: true, headerClassName: 'custom-header' },
    { field: "MaxCTC", headerName: "MAX CTC", width: 200, editable: true, headerClassName: 'custom-header' },
    { field: "MaxLoanAmount", headerName: "MAX LOAN AMOUNT", width: 220, editable: true, headerClassName: 'custom-header' },
    { field: "InterestRate", headerName: "INTEREST RATE(%)", width: 200, editable: true, headerClassName: 'custom-header' },
    {
      field: "actions",
      headerName: "ACTIONS",
      width: 166,
      headerClassName: 'custom-header',
      renderCell: (params) => (
        <div>
          <IconButton
            color="secondary"
            onClick={() => setEditingRowId(params.row.CTCSlabID)}
            style={{ marginLeft: "35px" }}
          >
            <EditIcon />
          </IconButton>
          <IconButton
            onClick={() => handleDeleteRow(params.row.CTCSlabID)}
            style={{ marginLeft: "5px" }}
          >
            <DeleteOutlinedIcon sx={{ color: 'red' }} />
          </IconButton>
        </div>
      ),
    },
  ];

  useEffect(() => {
    async function fetchCompanyData() {
      try {
        const companyData = await postRequest(ServerConfig.url, REPORTS, {
          query: `select pn_CompanyID, CompanyName from paym_Company where company_user_id = '${user}'`,
        });
        if (companyData.data.length > 0) {
          setCompanyID(companyData.data[0].pn_CompanyID);
          setCompanyName(companyData.data[0].CompanyName);
        }
      } catch (error) {
        console.error('Error fetching company data:', error);
        alert("Failed to fetch company data. Please try again later.");
      }
    }
    fetchCompanyData();
  }, [user]);

  useEffect(() => {
    async function fetchBranchData() {
      if (companyID) {
        try {
          const branchData = await postRequest(ServerConfig.url, REPORTS, {
            query: `select * from paym_branch where pn_CompanyID = '${companyID}'`,
          });
          setBranches(branchData.data);
          if (branchData.data.length > 0) {
            setBranchID(branchData.data[0].pn_BranchID);
          }
        } catch (error) {
          console.error('Error fetching branch data:', error);
          alert("Failed to fetch branch data. Please try again later.");
        }
      }
    }
    fetchBranchData();
  }, [companyID]);

  useEffect(() => {
    async function fetchLoanData() {
      if (companyID && branchID) {
        try {
          const loanData = await postRequest(ServerConfig.url, REPORTS, {
            query: `SELECT * FROM paym_Loan 
                    WHERE pn_CompanyID = '${companyID}' 
                    AND Pn_BranchID = '${branchID}'`,
          });
          setLoans(loanData.data);
          if (loanData.data.length > 0) {
            setLoanName(loanData.data[0].v_LoanName);
          }
        } catch (error) {
          console.error('Error fetching loan data:', error);
          alert("Failed to fetch loan data. Please try again later.");
        }
      }
    }
    fetchLoanData();
  }, [companyID, branchID]);

  useEffect(() => {
    async function fetchCTCSlabData() {
      setLoading(true);
      try {
        const ctcSlabData = await postRequest(ServerConfig.url, REPORTS, {
          query: `SELECT CTCSlabID, MinCTC, MaxCTC, MaxLoanAmount, InterestRate 
                  FROM [dbo].[CTCSlab] 
                  WHERE pn_CompanyID = '${companyID}' 
                  AND pn_BranchID = '${branchID}' 
                  AND LoanType = '${loanName}'`
        });

        const formattedRows = ctcSlabData.data.map((row, index) => ({
          id: row.CTCSlabID || index + 1,
          CTCSlabID: row.CTCSlabID,
          MinCTC: row.MinCTC,
          MaxCTC: row.MaxCTC,
          MaxLoanAmount: row.MaxLoanAmount,
          InterestRate: row.InterestRate,
        }));

        setRows(formattedRows);
      } catch (error) {
        console.error('Error fetching CTC slab data:', error);
        alert("Failed to fetch CTC slab data. Please try again later.");
      } finally {
        setLoading(false);
      }
    }

    if (companyID && branchID && loanName) {
      fetchCTCSlabData();
    }
  }, [companyID, branchID, loanName]);

  const handleAddRow = () => {
    const lastRow = rows[rows.length - 1];
    if (lastRow && (!lastRow.MinCTC || !lastRow.MaxCTC || !lastRow.MaxLoanAmount || !lastRow.InterestRate)) {
       toast.dismiss();
      toast.warning("Please fill all fields in the current row before adding a new row.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    const newId = rows.length > 0 ? Math.max(...rows.map(row => row.CTCSlabID)) + 1 : 1;
    const lastMaxCTC = rows.length > 0 ? rows[rows.length - 1].MaxCTC : 0;
    const newRow = {
      id: newId,
      CTCSlabID: newId,
      MinCTC: lastMaxCTC + 1,
      MaxCTC: '',
      MaxLoanAmount: '',
      InterestRate: '',
      isNew: true,
    };
    setRows([...rows, newRow]);
  };

  const handleProcessRowUpdate = (newRow) => {
    const updatedRows = rows.map((row) =>
      row.id === newRow.id ? newRow : row
    );
    setRows(updatedRows);
    return newRow;
  };

  const handleSubmit = async () => {
    let saveSuccessful = true;
    try {
       toast.dismiss();
      setLoading(true);
      for (const row of rows) {
        if (row.isNew || row.id === editingRowId) {
          if (!row.MinCTC || !row.MaxCTC || !row.MaxLoanAmount || !row.InterestRate) {
            toast.error("Please fill all fields before saving.", {
        position: "top-center",
        autoClose: 1000,
      });
            saveSuccessful = false;
            break;
          }
          const query = row.isNew
            ? `INSERT INTO [dbo].[CTCSlab] (
                pn_CompanyID, pn_BranchID, LoanType, MinCTC, MaxCTC, MaxLoanAmount, InterestRate
              ) VALUES (
                '${companyID}', '${branchID}', '${loanName}', '${row.MinCTC}', '${row.MaxCTC}', '${row.MaxLoanAmount}', '${row.InterestRate}'
              )`
            : `UPDATE [dbo].[CTCSlab] SET
                MinCTC='${row.MinCTC}', MaxCTC='${row.MaxCTC}',
                MaxLoanAmount='${row.MaxLoanAmount}', InterestRate='${row.InterestRate}'
              WHERE CTCSlabID=${row.CTCSlabID}`;

          const response = await postRequest(ServerConfig.url, SAVE, { query });

          if (response.status !== 200) {
            console.error("Error response:", response);
            saveSuccessful = false;
          }
        }
      }
      if (saveSuccessful) {
        toast.info("Data saved successfully", {
        position: "top-center",
        autoClose: 1000,
      });
        setRows([]);
        setEditingRowId(null);
        navigate("/CTCSlabTable");
      } else {
        toast.error("Some rows could not be saved. Check console for details.", {
        position: "top-center",
        autoClose: 1000,
      });
      }
    } catch (error) {
      console.error("Error saving data:", error);
      toast.error("Failed to save data", {
        position: "top-center",
        autoClose: 1000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAllRows = async () => {
  if (loading) return;
  setLoading(true);

  try {
    toast.dismiss();

    // 1. Validate we have data to save
    if (rows.length === 0) {
      toast.error("No CTC slab data to save", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    // 2. Get existing data from database
    const existingData = await postRequest(ServerConfig.url, REPORTS, {
      query: `SELECT * FROM [dbo].[CTCSlab] 
              WHERE pn_CompanyID = '${companyID}' 
              AND pn_BranchID = '${branchID}'
              AND LoanType = '${loanName}'`
    });
    
    const existingRecords = existingData.data || [];

    // 3. Compare and build queries
    let actualChanges = 0;
    const queries = [];
    const seenSlabs = new Set();

    for (const row of rows) {
      // Skip duplicates in current batch
      if (seenSlabs.has(row.CTCSlabID)) continue;
      seenSlabs.add(row.CTCSlabID);

      const existingRow = existingRecords.find(item => 
        item.CTCSlabID === row.CTCSlabID
      );

      // Prepare current values
      const currentValues = {
        MinCTC: row.MinCTC,
        MaxCTC: row.MaxCTC,
        MaxLoanAmount: row.MaxLoanAmount,
        InterestRate: row.InterestRate
      };

      if (existingRow) {
        // Check if ANY field has changed
        const isChanged = Object.keys(currentValues).some(key => {
          return existingRow[key] != currentValues[key]; // != for type coercion
        });

        if (!isChanged) continue; // Skip unchanged records

        actualChanges++;
        
        queries.push(`UPDATE [dbo].[CTCSlab] SET
          MinCTC='${currentValues.MinCTC}',
          MaxCTC='${currentValues.MaxCTC}',
          MaxLoanAmount='${currentValues.MaxLoanAmount}',
          InterestRate='${currentValues.InterestRate}'
          WHERE CTCSlabID=${row.CTCSlabID}
        `);
      } else {
        // New record (always considered a change)
        actualChanges++;
        
        queries.push(`INSERT INTO [dbo].[CTCSlab] (
          pn_CompanyID, pn_BranchID, LoanType, 
          MinCTC, MaxCTC, MaxLoanAmount, InterestRate
        ) VALUES (
          '${companyID}', '${branchID}', '${loanName}',
          '${currentValues.MinCTC}', '${currentValues.MaxCTC}',
          '${currentValues.MaxLoanAmount}', '${currentValues.InterestRate}'
        )`);
      }
    }

    // 4. Handle results
    if (actualChanges === 0) {
      toast.error("Data already exists", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    // Only save if there are actual changes
    if (queries.length > 0) {
      await postRequest(ServerConfig.url, SAVE, { "query": queries.join("\n") });
      toast.info(`Data saved successfully!`, {
        position: "top-center",
        autoClose: 1000,
      });
      
      // Refresh data after save
      const updatedData = await postRequest(ServerConfig.url, REPORTS, {
        query: `SELECT * FROM [dbo].[CTCSlab] 
                WHERE pn_CompanyID = '${companyID}' 
                AND pn_BranchID = '${branchID}'
                AND LoanType = '${loanName}'`
      });
      
      const formattedRows = updatedData.data.map((row, index) => ({
        id: row.CTCSlabID || index + 1,
        CTCSlabID: row.CTCSlabID,
        MinCTC: row.MinCTC,
        MaxCTC: row.MaxCTC,
        MaxLoanAmount: row.MaxLoanAmount,
        InterestRate: row.InterestRate,
      }));

      setRows(formattedRows);
    }

  } catch (error) {
    console.error("Save failed:", error);
    toast.error("Failed to save data. Please try again.", {
      position: "top-center",
      autoClose: 1000,
    });
  } finally {
    setLoading(false);
    setEditingRowId(null);
  }
};
  return (
    <Grid container style={{ backgroundColor: '#f5f5f5' }}>
      <div style={{ width: '100%' }}>
        <Navbar />
        <Box height={40} />
        <Box sx={{ display: "flex" }}>
          <Sidenav />
          <Grid item xs={12} md={10} style={{ margin: '0 auto' }}>
            <div>
              <Grid container justifyContent="center">
                <AppBar position="static" sx={{ width: '93%', marginTop: "70px", minHeight: "60px" }}>
                  <Toolbar sx={{ justifyContent: 'left', height: '100%' }}>
                    <Typography
                      variant="h5"
                      gutterBottom
                      sx={{ textAlign: 'left', fontWeight: 'bold', color: 'white', lineHeight: '60px' }}
                    >
                      LOAN SLAB
                    </Typography>
                  </Toolbar>
                </AppBar>
                <div style={{ padding: '20px', border: '1px solid #ccc', width: '93%', backgroundColor: 'white' }}>
                  <Grid container spacing={2} style={{ padding: '10px', justifyContent: 'center', width: '95%' }}>
                    <Grid item xs={12} sm={4}> 
                      <TextField
                        label="Company Name"
                        variant="outlined"
                        fullWidth
                        value={companyName}
                        InputLabelProps={{
                          shrink: true,
                          sx: {
                            color: 'black',
                            '&.Mui-focused': { color: 'black' },
                            '&.Mui-error': { color: 'black' },
                          },
                        }}
                        sx={{
                         
                          borderRadius: "10px",
                          "& .MuiOutlinedInput-root": {
                          
                            borderRadius: "10px",
                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "gray" },
                            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                            "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                          },
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={4}> 
                      <TextField
                        select
                        label="Branch"
                        variant="outlined"
                        fullWidth
                        value={branchID}
                        onChange={(e) => setBranchID(e.target.value)}
                        InputLabelProps={{
                          shrink: true,
                          sx: {
                            color: 'black',
                            '&.Mui-focused': { color: 'black' },
                            '&.Mui-error': { color: 'black' },
                          },
                        }}
                        sx={{
                         
                          borderRadius: "10px",
                          "& .MuiOutlinedInput-root": {
                          
                            borderRadius: "10px",
                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "gray" },
                            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                            "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                          },
                        }}
                      >
                        {branches.map((branch) => (
                          <MenuItem key={branch.pn_BranchID} value={branch.pn_BranchID}>
                            {branch.BranchName}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                     <Grid item xs={12} sm={4}> 
                      <TextField
                        select
                        label="Loan Type"
                        variant="outlined"
                        fullWidth
                        value={loanName}
                        onChange={(e) => setLoanName(e.target.value)}
                        InputLabelProps={{
                          shrink: true,
                          sx: {
                            color: 'black',
                            '&.Mui-focused': { color: 'black' },
                            '&.Mui-error': { color: 'black' },
                          },
                        }}
                        sx={{
                        
                          borderRadius: "10px",
                          "& .MuiOutlinedInput-root": {
                           
                            borderRadius: "10px",
                            "& .MuiOutlinedInput-notchedOutline": { borderColor: "gray" },
                            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                            "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: "black" },
                          },
                        }}
                      >
                        {loans.map((loan) => (
                          <MenuItem key={loan.pn_LoanID} value={loan.v_LoanName}>
                            {loan.v_LoanName}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </div>
                <Box style={{ height: "auto", width: "98%", display: "flex", justifyContent: "center" }}>
                  <Grid container justifyContent="center" style={{ width: '95%' }}>
                    <DataGrid
                      rows={rows}
                      columns={columns}
                      processRowUpdate={handleProcessRowUpdate}
                      editMode="cell"
                        getRowHeight={() => 33}
                      getRowClassName={(params) =>
                        params.indexRelativeToCurrentPage % 2 === 0 ? 'even-row' : 'odd-row'
                      }
                      sx={{
                        '& .even-row': {
                          backgroundColor: '#cde3f2',
                          '&:hover': {
                            backgroundColor: '#dae7ef',
                          },
                        },
                        '& .odd-row': {
                          backgroundColor: '#ffffff',
                          '&:hover': {
                            backgroundColor: '#dae7ef',
                          },
                        },
                        '& .custom-header': {
                          backgroundColor: '#f4f4f4',
                          color: 'black',
                          fontWeight: 'bold',
                        },
                      }}
                    />
                  </Grid>
                </Box>
                <Grid item container justifyContent="flex-end" style={{ marginTop: 10, paddingBottom: "20px" }}>
                  <Button variant="contained" color="primary" onClick={handleAddRow}>
                    Add Row
                  </Button>
                  <Grid style={{ paddingRight: "30px" }}>
                    <Button variant="contained" color="primary" onClick={handleSaveAllRows} style={{ marginLeft: 10 }} disabled={loading}>
                      {loading ? 'Saving...' : 'Save'}
                    </Button>
                  </Grid>
                </Grid>
              </Grid>
            </div>
          </Grid>
        </Box>
      </div>
    </Grid>
  );
};

export default CTCSlabTable;

