import React, { useEffect, useState } from 'react';
import { AppBar, Toolbar } from '@mui/material';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Button,
  IconButton,
  Tooltip,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Grid,
  Box,
  CircularProgress,
} from '@mui/material';
import nodata from '../../../images/NoDataImage.jpeg';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { blue, green, purple, red } from '@mui/material/colors';
import Sidenav from "../../Home Page/Sidenav";
import Navbar from "../../Home Page/Navbar";
import { postRequest } from '../../../serverconfiguration/requestcomp';
import { ServerConfig } from '../../../serverconfiguration/serverconfig';
import { REPORTS } from '../../../serverconfiguration/controllers';
// import { Document, Page } from 'react-pdf'; // react-pdf package

const EmployeeReimbursement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [editedEmployee, setEditedEmployee] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const orange = '#FFA500'; // Define the color
  const [employeeImages, setEmployeeImages] = useState({}); // State to store images

  // Fetch Data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch employee reimbursements
        const response = await postRequest(ServerConfig.url, REPORTS, {
          query: 'SELECT * FROM employee_reimbursements',
        });
  
        if (response?.data) {
          const processedData = response.data.map((row) => ({
            employeeName: row.employee,
            date: row.start_date,
            enddate: row.end_date,
            reimburseCategory: row.category,
            employeeReimburseAmount: row.amount,
            totalAmountApproved: row.Total_Amount_approved,
            status: row.Status,
            id: row.id,
            description: row.description,
          }));
  
          // Fetch employee images after employee data is fetched
          await fetchEmployeeImages(processedData);
  
          // Sort employees by status
          processedData.sort((a, b) => {
            if (a.status === 'Pending' && b.status !== 'Pending') return -1;
            if (a.status !== 'Pending' && b.status === 'Pending') return 1;
            return 0;
          });
  
          setEmployees(processedData); // Set the employee data
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
  
    fetchData(); // Fetch the data
  }, []);

  const fetchEmployeeImages = async (employees) => {
    // Get employee IDs from the employee list
    const employeeIds = employees.map((employee) => employee.id).join(',');
  
    try {
      const query = `
        SELECT id, attachments 
        FROM employee_reimbursements 
        WHERE id IN (${employeeIds});
      `;
  
      // Make a request to fetch image data from the server
      const response = await postRequest(ServerConfig.url, REPORTS, { query });
  
      if (response.status === 200) {
        // Prepare an object to map employee IDs to image data
        const images = {};
        response.data.forEach((item) => {
          images[item.id] = item.attachments; // Store the image data by employee ID
        });
        setEmployeeImages(images); // Update the state with the fetched images
      }
    } catch (error) {
      console.error('Error fetching employee images:', error);
    }
  };
  
  

  const getImageSrc = (employeeId) => {
    // Get the image or file data based on employee ID
    const fileData = employeeImages[employeeId];
  
    if (!fileData) return nodata;
  
    // Check if the file is a PDF
    const isPDF = fileData.startsWith('%PDF');  // PDF files start with '%PDF'
  
    if (isPDF) {
      return null; // Return null for PDF, we'll handle it separately
    } else {
      return `data:image/jpeg;base64,${fileData}`; // Default to image display
    }
  };

  const renderFile = (employeeId) => {
    const fileData = employeeImages[employeeId];
  
    if (!fileData) return null;
  
    const isPDF = fileData.startsWith('%PDF');
  
    if (isPDF) {
      // Create a data URL for the PDF file
      const fileUrl = `data:application/pdf;base64,${fileData}`;
  
      return (
        <Box style={{ width: '100%', height: 'auto' }}>
          <Typography variant="body1">
            This is a PDF file. You can download it using the button below.
          </Typography>
          
          {/* Button to download the PDF */}
          <Button variant="contained" color="primary">
            <a href={fileUrl} download={`employee_${employeeId}_reimbursement.pdf`} style={{ textDecoration: 'none', color: 'white' }}>
              Download PDF
            </a>
          </Button>
        </Box>
      );
    } else {
      // For image files, render the image
      return <img src={`data:image/jpeg;base64,${fileData}`} alt="Employee" width={800} height={800} />;
    }
  };
  // Handlers
  const handleSearchChange = (event) => setSearchTerm(event.target.value);

  const filteredEmployees = employees.filter((employee) =>
    ['employeeName', 'reimburseCategory', 'employeeReimburseAmount', 'status', 'totalAmountApproved']
      .some((key) => employee[key]?.toString().toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleOpenDialog = (employee) => {
    setSelectedEmployee(employee);
    console.log("Attachments in varbinary format:", employee.attachments);    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedEmployee(null);
  };

  const handleOpenEditDialog = (employee) => {
    setEditedEmployee(employee);
    setOpenEditDialog(true);
  };

  const handleCloseEditDialog = () => {
    setOpenEditDialog(false);
    setEditedEmployee(null);
  };
// Modify handleEditChange to update 'totalAmountApproved' automatically when status is 'Approved'
const handleEditChange = (event) => {
  const { name, value } = event.target;

  setEditedEmployee((prev) => {
    let updatedData = { ...prev, [name]: value };

    // Automatically update 'Total Amount Approved' if status is 'Approved'
    if (name === "status" && value === "Approved") {
      updatedData.totalAmountApproved = prev.employeeReimburseAmount;
    }

    return updatedData;
  });
};
  const handleDelete = async (employee) => {
    if (window.confirm(`Are you sure you want to delete this reimbursement?`)) {
      try {
        const response = await postRequest(ServerConfig.url, REPORTS, {
          query: `DELETE FROM employee_reimbursements WHERE id=${employee.id}`,
        });
        if (response?.success) {
          setEmployees((prev) => prev.filter((emp) => emp.id !== employee.id));
        }
      } catch (error) {
        console.error("Failed to delete reimbursement:", error);
      }
    }
  };
  

  const handleSaveEdit = async () => {
    try {
      const response = await postRequest(ServerConfig.url, REPORTS, {
        query: `UPDATE employee_reimbursements SET 
          category='${editedEmployee.reimburseCategory}', 
          amount=${editedEmployee.employeeReimburseAmount}, 
          description='${editedEmployee.description}', 
          status='${editedEmployee.status}',
          total_amount_approved=${editedEmployee.totalAmountApproved || 'NULL'}
          WHERE id=${editedEmployee.id}`,
      });
  
      if (response?.success) {
        setEmployees((prev) =>
          prev.map((emp) => (emp.id === editedEmployee.id ? editedEmployee : emp))
        );
        handleCloseEditDialog();
      }
    } catch (error) {
      console.error("Failed to save edited employee:", error);
    }
  };
  
  

 
const formatDate = (date) => {
  const newDate = new Date(date);
  const day = newDate.getDate().toString().padStart(2, '0');
  const month = (newDate.getMonth() + 1).toString().padStart(2, '0');
  const year = newDate.getFullYear();
  return `${day}-${month}-${year}`;
};

  return (
    <Grid container sx={{ backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
      <Navbar />
      <Box height={30} />
      <Grid container>
        <Sidenav />
        <Grid item xs={12} sm={10} md={9} lg={8} xl={7} sx={{ margin: '100px auto' }}>
          
           <AppBar
      position="static"
      elevation={1}
      sx={{
        backgroundColor: '#0077d4',
        color: 'white', // neutral dark text
      }}
    >
      <Toolbar sx={{ minHeight: 64, px: { xs: 2, sm: 3, md: 6 } }}>
        <IconButton
          edge="start"
          color="inherit"
          aria-label="reimbursement icon"
          sx={{ mr: 2 }}
          disableRipple
        >
         
        </IconButton>
        
        <Typography variant="h5" component="div" sx={{ fontWeight: 700 }}>
          EMPLOYEE REIMBURSEMENT FOR APPROVAL
        </Typography>
      </Toolbar>
    </AppBar>
        <Box
      sx={{
        border: '1px solid lightgray',
       backgroundColor:"white",
        p: 1,
        display: 'inline-block',
         width: '1006px',
      }}
     
    >
      <Box >
        <TextField
          label="Search"
          value={searchTerm}
          onChange={handleSearchChange}
          fullWidth
          variant="outlined"
          aria-label="Search input"
         
          sx={{
      width: '380px',
      marginRight: "600px",
      "& .MuiInputLabel-root": {
        color: "black",
      },
      "& .MuiInputLabel-root.Mui-focused": {
        color: "black",
      },
      "& .MuiOutlinedInput-root": {
        backgroundColor: "#fff",
        borderRadius: "10px",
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
      "& .MuiFormHelperText-root": {
        color: "black",
      },
    }}
        />
      </Box>
    </Box>
          <TableContainer component={Paper}>
  <Table>
   <TableHead sx={{ backgroundColor: '#f0f0f0' }}>
  <TableRow>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', padding: '3px' }}>EMPLOYEE NAME</TableCell>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', marginLeft: '10px' }}>START DATE</TableCell>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', marginLeft: '3px' }}>END DATE</TableCell>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', padding: '3px' }}>REIMBURSE CATEGORY</TableCell>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', padding: '3px' }}>EMPLOYEE REIMBURSE AMOUNT</TableCell>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', padding: '3px' }}>TOTAL AMOUNT APPROVED</TableCell>
    <TableCell sx={{ width: '150px', lineHeight: '1.2', fontSize: '0.875rem', marginLeft: '5px' }}>STATUS</TableCell>
    <TableCell sx={{ width: '100px', lineHeight: '1.2', fontSize: '0.875rem', marginLeft: '15px' }}>ACTIONS</TableCell>
  </TableRow>
</TableHead>

    <TableBody>
      {filteredEmployees.length > 0 ? (
        filteredEmployees.map((employee) => (
          <TableRow key={employee.id}  sx={{ height: '20px' }}>
            <TableCell sx={{padding: '2px', lineHeight: '2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {employee.employeeName}
            </TableCell>
            <TableCell sx={{ padding: '2px', lineHeight: '2',whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {formatDate(employee.date)}
            </TableCell>
            <TableCell sx={{ padding: '2px', lineHeight: '2',whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {formatDate(employee.enddate)}
            </TableCell>
            <TableCell sx={{padding: '2px', lineHeight: '2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {employee.reimburseCategory}
            </TableCell>
            <TableCell sx={{padding: '2px', lineHeight: '2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {employee.employeeReimburseAmount}
            </TableCell>
            <TableCell sx={{ padding: '2px', lineHeight: '2',whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {employee.totalAmountApproved}
            </TableCell>
            <TableCell sx={{ padding: '2px', lineHeight: '2',}}>
              <Typography
                sx={{
                  color:
                    employee.status === 'Approved'
                      ? green[500]
                      : employee.status === 'Rejected'
                      ? red[500]
                      : employee.status === 'Pending'
                      ? orange[500]
                      : 'inherit', // Default color
                }}
              >
                {employee.status}
              </Typography>
            </TableCell>
            <TableCell sx={{ padding: '2px', lineHeight: '2',}}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Tooltip title="View">
                <IconButton onClick={() => handleOpenDialog(employee)} sx={{ color: blue[400] }}>
                  <VisibilityIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Edit">
                <IconButton onClick={() => handleOpenEditDialog(employee)} sx={{ color: purple[400] }}>
                  <EditIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Delete">
                <IconButton onClick={() => handleDelete(employee)} sx={{ color: red[400] }}>
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
          </Box> 
           </TableCell>
          </TableRow>
        ))
      ) : (
        <TableRow>
          <TableCell colSpan={7} align="center">
            {loading ? <CircularProgress /> : 'No records found'}
          </TableCell>
        </TableRow>
      )}
    </TableBody>
  </Table>
</TableContainer>

        </Grid>
      </Grid>

      {/* View Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>View Employee Reimbursement</DialogTitle>
        <DialogContent>
          {selectedEmployee && (
            <Box>
              <Typography><strong>Employee Name:</strong> {selectedEmployee.employeeName}</Typography>
              <Typography><strong>Date:</strong> {formatDate(selectedEmployee.date)}</Typography>
<Typography><strong>Date:</strong> {formatDate(selectedEmployee.enddate)}</Typography>

              <Typography><strong>Category:</strong> {selectedEmployee.reimburseCategory}</Typography>
              <Typography><strong>Amount:</strong> {selectedEmployee.employeeReimburseAmount}</Typography>
              <Typography><strong>Total Amount Approved:</strong> {selectedEmployee.totalAmountApproved}</Typography> {/* Added */}
              <Typography><strong>Description:</strong> {selectedEmployee.description}</Typography>
  {/* Render the file based on its type (Image or PDF) */}
  {renderFile(selectedEmployee.id)}
        
        {/* If it's a PDF, add download button below the details */}
        <Button variant="contained" color="primary" style={{ marginTop: '10px' }}>
          <a href={`data:application/pdf;base64,${employeeImages[selectedEmployee.id]}`} 
             download={`employee_${selectedEmployee.id}_reimbursement.pdf`} 
             style={{ textDecoration: 'none', color: 'white' }}>
            Download PDF
          </a>
          </Button>
          </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} color="primary">Close</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={openEditDialog} onClose={handleCloseEditDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Employee Reimbursement</DialogTitle>
        <DialogContent>
          {editedEmployee && (
            <Box component="form" sx={{ mt: 2 }}>
              <TextField
                label="Category"
                name="reimburseCategory"
                value={editedEmployee.reimburseCategory}
                onChange={handleEditChange}
                fullWidth
                sx={{ mb: 2 }}
              />
              <TextField
                label="Amount"
                name="employeeReimburseAmount"
                value={editedEmployee.employeeReimburseAmount}
                onChange={handleEditChange}
                fullWidth
                sx={{ mb: 2 }}
              />
                <TextField
          label="Status"
          name="status"
          select
          value={editedEmployee.status || 'Pending'}
          onChange={handleEditChange}
          fullWidth
          sx={{ mb: 2 }}
          SelectProps={{
            native: true,
          }}
        >
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
          
        </TextField>
               <TextField
        label="Total Amount Approved" /* Added */
        name="totalAmountApproved" /* New field */
        value={editedEmployee.totalAmountApproved || ''} /* Safeguard null values */
        onChange={handleEditChange}
        fullWidth
        sx={{ mb: 2 }}
      />

              <TextField
                label="Description"
                name="description"
                value={editedEmployee.description}
                onChange={handleEditChange}
                fullWidth
                multiline
                rows={3}
                sx={{ mb: 2 }}
              />
              
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseEditDialog} color="primary">Cancel</Button>
          <Button onClick={handleSaveEdit} color="primary" variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Grid>
  );
};

export default EmployeeReimbursement;
