import React, { useState, useEffect } from 'react';
import {
  Grid,
  Card,
  TextField,
  Button,
  Typography,
  FormControl,
  MenuItem,
  Select,
  FormHelperText,
  Box,
  Container,
  CardContent,
  InputLabel
} from '@mui/material';
import { postRequest } from '../../../serverconfiguration/requestcomp';
import { ServerConfig } from '../../../serverconfiguration/serverconfig';
import { useNavigate } from 'react-router-dom';
import { REPORTS, SAVE } from '../../../serverconfiguration/controllers';
import { toast } from 'react-toastify';
import DoneOutlineIcon from '@mui/icons-material/DoneOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import Navbar from "../../Home Page-comapny/Navbar1";
import Sidenav from "../../Home Page-comapny/Sidenav1";
import { DataGrid } from '@mui/x-data-grid';
import { AppBar, Toolbar, IconButton } from '@mui/material';


export default function LoanMaster() {
  const navigate = useNavigate();
  const [company, setCompany] = useState([]);
  const [branch, setBranch] = useState([]);
  const [pnCompanyId, setPnCompanyId] = useState('');
  const [isloggedin, setIsloggedin] = useState(sessionStorage.getItem('user'));
  const [loanData, setLoanData] = useState([]);

 
  // Fetch company data
  useEffect(() => {
    async function getData() {
      try {
        const companyData = await postRequest(ServerConfig.url, REPORTS, {
          query: `select * from paym_Company where company_user_id = '${isloggedin}'`,
        });
        setCompany(companyData.data);
        if (companyData.data.length > 0) {
          setPnCompanyId(companyData.data[0].pn_CompanyID); // Set default company ID
        }
      } catch (error) {
        console.error('Error fetching company data:', error);
      }
    }
    getData();
  }, [isloggedin]);

  // Fetch branch data based on company selection
  useEffect(() => {
    async function getData() {
      try {
        const branchData = await postRequest(ServerConfig.url, REPORTS, {
          query: `select * from paym_branch where pn_CompanyID = '${pnCompanyId}'`,
        });
        setBranch(branchData.data);
      } catch (error) {
        console.error('Error fetching branch data:', error);
      }
    }
    if (pnCompanyId) {
      getData();
    }
  }, [pnCompanyId]);

  useEffect(() => {
    const fetchLoanData = async () => {
      try {
        const response = await postRequest(ServerConfig.url, REPORTS, {
          query: `SELECT pn_Companyid, v_LoanName, v_LoanCode, status, Pn_BranchID FROM [dbo].[paym_Loan]`,
        });
  
        // Add CompanyName and BranchName based on pn_Companyid and Pn_BranchID
        const modifiedData = response.data.map((loan) => ({
          ...loan,
          CompanyName: company.find((c) => c.pn_CompanyID === loan.pn_Companyid)?.CompanyName || 'Unknown Company',
          BranchName: branch.find((b) => b.pn_BranchID === loan.Pn_BranchID)?.BranchName || 'Unknown Branch',
          id: `${loan.pn_Companyid}-${loan.v_LoanCode}`, // Ensure uniqueness
        }));
  
        setLoanData(modifiedData);  // Set the modified loan data with names
      } catch (error) {
        console.error('Error fetching loan data:', error);
      }
    };
    fetchLoanData();
  }, [company, branch]);  // Re-run the effect when company or branch data changes

    const columns = [
    { field: 'CompanyName', headerName: 'COMPANY NAME', width: 223,},
    { field: 'v_LoanName', headerName: 'LOAN NAME', width: 228 , },
    { field: 'v_LoanCode', headerName: 'LOAN CODE', width: 206 ,},
    { field: 'status', headerName: 'STATUS', width: 206, },
    { field: 'BranchName', headerName: 'BRANCH NAME', width: 206 , cellClassName: 'branch-column-cell',} ,// Show Branch Name here
    
  ];

  // Form validation schema using Yup
// Update Yup Validation Schema with proper regex for multiple characters
const validationSchema = Yup.object({
  pnCompanyId: Yup.string().required('Please select a Company ID'),
  pnBranchId: Yup.string().required('Please select a Branch ID'),
  vLoanName: Yup.string()
    .matches(/^[A-Za-z0-9\s]{1,50}$/, 'Loan Name must be alphanumeric and up to 50 characters')
    .required('Loan Name is required'),
  vLoanCode: Yup.string()
    .matches(/^[A-Za-z0-9\s]{1,50}$/, 'Loan Code must be alphanumeric and up to 50 characters')
    .required('Loan Code is required'),
  status: Yup.string()
    .matches(/^[A-Za-z]+$/, 'Status must contain only alphabetic characters')
    .required('Status is required'),
});

// Handle form submission with console log for debugging

const handleSubmit = async (values, { resetForm }) => {
  console.log("Submitting values:", values); // Debug log

  try {
    const response = await postRequest(ServerConfig.url, REPORTS, {
      query: `INSERT INTO [dbo].[paym_Loan] 
                ([pn_Companyid], [v_LoanName], [v_LoanCode], [status], [Pn_BranchID]) 
              VALUES 
                ('${values.pnCompanyId}', '${values.vLoanName}', '${values.vLoanCode}', '${values.status}', '${values.pnBranchId}')`,
    });

    console.log("Response:", response); // Debug API response

    if (response?.status === 200) {
      toast.success("Data saved successfully!", {
        position: "top-center",
        autoClose: 2000,
      });

      // Create new loan object
      const newLoan = {
        pn_Companyid: values.pnCompanyId,
        v_LoanName: values.vLoanName,
        v_LoanCode: values.vLoanCode,
        status: values.status,
        Pn_BranchID: values.pnBranchId,
        CompanyName:
          company.find((c) => c.pn_CompanyID === values.pnCompanyId)?.CompanyName ||
          "Unknown Company",
        BranchName:
          branch.find((b) => b.pn_BranchID === values.pnBranchId)?.BranchName ||
          "Unknown Branch",
        id: `${values.pnCompanyId}-${values.vLoanCode}`, // Unique row ID
      };

      // Update loanData state
      setLoanData((prevData) => [...prevData, newLoan]);

      resetForm(); // Reset form
      // navigate("/LoanList"); // Uncomment if navigation is needed
    } else {
      toast.error("Failed to save data. Please try again.", {
        position: "top-center",
        autoClose: 2000,
      });
    }
  } catch (error) {
    console.error("Error saving data:", error);
    toast.error("Something went wrong while saving!", {
      position: "top-center",
      autoClose: 2000,
    });
  }
};


  // Handle form cancellation
  // const handleCancel = (resetForm) => {
  //   resetForm(); // Reset the form on cancel
  // };
  
 return (
  <div style={{ backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
    <Grid container>
      {/* Navbar */}
      <Grid item xs={12}>
        <Navbar />
      </Grid>

      {/* Sidebar and Main Content */}
      <Grid item xs={12} sx={{ display: "flex", flexDirection: "row" }}>
        {/* Sidebar */}
        <Grid item xs={2} sx={{ display: { xs: 'none', sm: 'block' } }}> {/* Hide on small screens */}
          <Sidenav />
        </Grid>

        {/* Main Content */}
        <Grid item xs={12} sm={10} sx={{  overflowY: "auto", margin: '0 auto',marginTop: '60px'  }}>
          <Card style={{ maxWidth: 1100, width: "100%",}}>
            <CardContent>
              <Box sx={{ position: 'relative', marginBottom: '20px' ,}}>
                <AppBar position="static" color="" elevation={1} sx={{ mb: 2, minHeight: "70px", backgroundColor: "#0077d4" }}>
                  <Toolbar>
                    <Typography variant="h5" gutterBottom component="div" sx={{ flexGrow: 1, textAlign: 'left', fontWeight: 'bold', color: 'white' }}>
                      LOAN MASTER
                    </Typography>
                  </Toolbar>
                </AppBar>
              </Box>

              <Formik
                initialValues={{
                  pnCompanyId: pnCompanyId || '',
                  pnBranchId: '',
                  vLoanName: '',
                  vLoanCode: '',
                  status: '',
                }}
                validationSchema={validationSchema}
                onSubmit={(values, { resetForm }) => handleSubmit(values, { resetForm })}
                enableReinitialize
              >
                {({ values, handleChange, handleBlur, errors, touched, resetForm }) => (
                  <Form>
                    <Grid container spacing={2} sx={{ marginTop: '20px' }}>
                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth error={touched.pnCompanyId && Boolean(errors.pnCompanyId)}>
                          <TextField
                            value={company.find((c) => c.pn_CompanyID === values.pnCompanyId)?.CompanyName || ''}
                            variant="outlined"
                            fullWidth
                            label="Company Name"
                            InputLabelProps={{
    shrink: true,
    sx: {
      color: 'black', // Always set label color to black
      '&.Mui-focused': {
        color: 'black', // Keep label color black when focused
      },
      '&.Mui-error': {
        color: 'black', // Keep label color black when there's an error
      },
    },
  }}
  sx={{
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#fff",
      borderRadius: "10px", // This sets the input background to white
      "& fieldset": {
        borderWidth: "2px",
        borderRadius: "8px",
      },
      "&:hover fieldset": {
        borderColor: "black",
      },
      "&.Mui-focused fieldset": {
        borderColor: "black",
      },
      "&.Mui-error fieldset": {
        borderColor: "black",
      },
    },
  }}
                          />
                          {touched.pnCompanyId && errors.pnCompanyId && (
                            <FormHelperText sx={{ color: 'error.main' }}>{errors.pnCompanyId}</FormHelperText>
                          )}
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} sm={6}>
  <FormControl fullWidth error={touched.pnBranchId && Boolean(errors.pnBranchId)}>
    <InputLabel
      id="branch-select-label"
      sx={{
        color: 'black', // Always set label color to black
        '&.Mui-focused': {
          color: 'black', // Keep label color black when focused
        },
        '&.Mui-error': {
          color: 'black', // Keep label color black when there's an error
        },
      }}
    >
      Select a Branch
    </InputLabel>
    <Select
      name="pnBranchId"
      value={values.pnBranchId}
      onChange={handleChange}
      onBlur={handleBlur}
      displayEmpty
      labelId="branch-select-label" // Link the label to the select
      sx={{
        borderRadius: "10px",
        "& .MuiOutlinedInput-notchedOutline": {
          borderColor: "gray",
        },
        "&:hover .MuiOutlinedInput-notchedOutline": {
          borderColor: "black",
        },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
          borderColor: "black",
        },
        "&.Mui-error .MuiOutlinedInput-notchedOutline": {
          borderColor: "black",
        },
      }}
    >
     
      {branch.map((b) => (
        <MenuItem key={b.pn_BranchID} value={b.pn_BranchID}>
          {b.BranchName}
        </MenuItem>
      ))}
    </Select>
    {touched.pnBranchId && errors.pnBranchId && (
      <FormHelperText sx={{ color: 'error.main' }}>{errors.pnBranchId}</FormHelperText>
    )}
  </FormControl>
</Grid>


                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth error={touched.vLoanCode && Boolean(errors.vLoanCode)}>
                          <TextField
                            name="vLoanCode"
                            label={<span>Loan Code<span style={{ color: 'red', marginLeft: '0.2rem' }}>*</span></span>}
                            variant="outlined"
                            fullWidth
                            value={values.vLoanCode}
                            onChange={handleChange}
                            onBlur={handleBlur}
                           InputLabelProps={{
    shrink: true,
    sx: {
      color: 'black', // Always set label color to black
      '&.Mui-focused': {
        color: 'black', // Keep label color black when focused
      },
      '&.Mui-error': {
        color: 'black', // Keep label color black when there's an error
      },
    },
  }}
  sx={{
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#fff",
      borderRadius: "10px", // This sets the input background to white
      "& fieldset": {
        borderWidth: "2px",
        borderRadius: "8px",
      },
      "&:hover fieldset": {
        borderColor: "black",
      },
      "&.Mui-focused fieldset": {
        borderColor: "black",
      },
      "&.Mui-error fieldset": {
        borderColor: "black",
      },
    },
  }}
                          />
                          {touched.vLoanCode && errors.vLoanCode && (
                            <FormHelperText sx={{ color: 'error.main' }}>{errors.vLoanCode}</FormHelperText>
                          )}
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth error={touched.vLoanName && Boolean(errors.vLoanName)}>
                          <TextField
                            name="vLoanName"
                            label={<span>Loan Name<span style={{ color: 'red', marginLeft: '0.2rem' }}>*</span></span>}
                            variant="outlined"
                            fullWidth
                            value={values.vLoanName}
                            onChange={handleChange}
                            onBlur={handleBlur}
                           InputLabelProps={{
    shrink: true,
    sx: {
      color: 'black', // Always set label color to black
      '&.Mui-focused': {
        color: 'black', // Keep label color black when focused
      },
      '&.Mui-error': {
        color: 'black', // Keep label color black when there's an error
      },
    },
  }}
  sx={{
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#fff",
      borderRadius: "10px", // This sets the input background to white
      "& fieldset": {
        borderWidth: "2px",
        borderRadius: "8px",
      },
      "&:hover fieldset": {
        borderColor: "black",
      },
      "&.Mui-focused fieldset": {
        borderColor: "black",
      },
      "&.Mui-error fieldset": {
        borderColor: "black",
      },
    },
  }}
                          />
                          {touched.vLoanName && errors.vLoanName && (
                            <FormHelperText sx={{ color: 'error.main' }}>{errors.vLoanName}</FormHelperText>
                          )}
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} sm={6}>
                        <FormControl fullWidth error={touched.status && Boolean(errors.status)}>
                          <TextField
                            name="status"
                            label={<span>Status<span style={{ color: 'red', marginLeft: '0.2rem' }}>*</span></span>}
                            variant="outlined"
                            fullWidth
                            value={values.status}
                            onChange={handleChange}
                            onBlur={handleBlur}
                            InputLabelProps={{
    shrink: true,
    sx: {
      color: 'black', // Always set label color to black
      '&.Mui-focused': {
        color: 'black', // Keep label color black when focused
      },
      '&.Mui-error': {
        color: 'black', // Keep label color black when there's an error
      },
    },
  }}
  sx={{
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#fff",
      borderRadius: "10px", // This sets the input background to white
      "& fieldset": {
        borderWidth: "2px",
        borderRadius: "8px",
      },
      "&:hover fieldset": {
        borderColor: "black",
      },
      "&.Mui-focused fieldset": {
        borderColor: "black",
      },
      "&.Mui-error fieldset": {
        borderColor: "black",
      },
    },
  }}
                          />
                          {touched.status && errors.status && (
                            <FormHelperText sx={{ color: 'error.main' }}>{errors.status}</FormHelperText>
                          )}
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} align="right">
                        <Button
                          style={{ margin: '0 5px' }}
                          type="submit"
                          variant="contained"
                          color="primary"
                        >
                          SAVE
                        </Button>
                      </Grid>
                    </Grid>
                  </Form>
                )}
              </Formik>

<DataGrid
  rows={loanData}
  columns={columns}
  className="custom-row-height"
  getRowId={(row) => `${row.pn_Companyid}-${row.v_LoanCode}`}
  getRowClassName={(params) =>
    params.indexRelativeToCurrentPage % 2 === 0 ? 'even-row' : 'odd-row'
  }
  sx={{
    marginTop: '20px',
    '& .even-row': {
      backgroundColor: '#cde3f2', // Light blue for even rows
      '&:hover': {
        backgroundColor: '#c0dbed', // White on hover
      },
    },
    '& .odd-row': {
      backgroundColor: '#ffffff', // White for odd rows
      '&:hover': {
        backgroundColor: '#c0dbed', // Keep white on hover
      },
    },
    '& .MuiDataGrid-columnHeader': {
      backgroundColor: '#f4f2f2', // Set header background color to gray
      color: 'black', // Optional: Set header text color to white for contrast
    },
  }}
/>



            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Grid>
  </div>
);
};
