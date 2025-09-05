
import React, { useState } from "react";
import {
  Button,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Grid,
  Box,
} from "@mui/material";
import * as XLSX from "xlsx";
import { postRequest } from "../../../serverconfiguration/requestcomp";
import { ServerConfig } from "../../../serverconfiguration/serverconfig";
import { SAVE } from "../../../serverconfiguration/controllers";
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Sidenav from "../../Home Page/Sidenav";
import Navbar from "../../Home Page/Navbar";
import { toast } from 'react-toastify';

const EmployeeBulkExcelSheetUpload = () => {
  const [data, setData] = useState([]);
  const [file, setFile] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        const binaryStr = event.target.result;
        const workbook = XLSX.read(binaryStr, { type: "binary" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        setData(jsonData);
      };
      reader.readAsBinaryString(selectedFile);
    }
  };

  const handleSave = async () => {
    try {
      // Check for duplicate EmployeeCodes
      const employeeCodes = data.map((row) => row.EmployeeCode);
      const duplicateCodes = employeeCodes.filter(
        (code, index) => employeeCodes.indexOf(code) !== index
      );

      if (duplicateCodes.length > 0) {
        alert(
          `Duplicate Employee Code(s) found: ${Array.from(
            new Set(duplicateCodes)
          ).join(", ")}`
        );
        return; // Stop the save operation
      }

      const employeeQueries = data
        .map((row) => {
          return `
          INSERT INTO [dbo].[paym_Employee] (
            [pn_CompanyID], [pn_BranchID], [EmployeeCode], [Employee_First_Name],
            [Employee_Middle_Name], [Employee_Last_Name], [DateofBirth], [Password],
            [Gender], [status], [Employee_Full_Name], [Readerid], [OT_Eligible],
            [Pfno], [Esino], [OT_calc], [CTC], [basic_salary], [Bank_code],
            [Bank_Name], [Branch_Name], [Account_Type], [MICR_code], [IFSC_Code],
            [Other_Info], [Reporting_person], [ReportingID], [Reporting_email],
            [Pan_no], [salary_type], [TDS_Applicable], [Flag], [role],
            [Blood_Group], [Phone_No], [Alternate_Phone_No], [permanent_address],
            [Aadhar_Card], [Current_Address], [accountNo], [Father_Name], [Address],
            [Email], [Alternate_Email], [Grade], [Overall_Experience], [Confirm_Password],
            [Salutation], [Marital_status], [Religion], [Nationality], [Mothers_Name],
            [Spouse_Name], [No_of_Children], [ID_Proof_Type], [Others_Specify],
            [ID_Card_No], [Current_HouseNo], [Permanent_HouseNo], [Current_AddressLine2],
            [Current_City], [Current_State], [Current_Pincode], [Permanent_AddressLine2],
            [Permanent_City], [Permanent_State], [Permanent_Pincode], [Training_Attended],
            [Training_Duration], [Position_Held], [Salary], [Person_Name], [RelationShip],
            [Contact_EmailId], [Contact_PhoneNo]
          ) VALUES (
            ${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.EmployeeCode}', '${row.Employee_First_Name}',
            '${row.Employee_Middle_Name}', '${row.Employee_Last_Name}', '${row.DateofBirth}', '${row.Password}',
            '${row.Gender}', '${row.status}', '${row.Employee_Full_Name}', ${row.Readerid}, '${row.OT_Eligible}',
            '${row.Pfno}', '${row.Esino}', ${row.OT_calc}, ${row.CTC}, ${row.basic_salary}, '${row.Bank_code}',
            '${row.Bank_Name}', '${row.Branch_Name}', '${row.Account_Type}', '${row.MICR_code}', '${row.IFSC_Code}',
            '${row.Other_Info}', '${row.Reporting_person}', ${row.ReportingID}, '${row.Reporting_email}',
            '${row.Pan_no}', '${row.salary_type}', '${row.TDS_Applicable}', '${row.Flag}', ${row.role},
            '${row.Blood_Group}', '${row.Phone_No}', '${row.Alternate_Phone_No}', '${row.permanent_address}',
            '${row.Aadhar_Card}', '${row.Current_Address}', '${row.accountNo}', '${row.Father_Name}', '${row.Address}',
            '${row.Email}', '${row.Alternate_Email}', '${row.Grade}', ${row.Overall_Experience}, '${row.Confirm_Password}',
            '${row.Salutation}', '${row.Marital_status}', '${row.Religion}', '${row.Nationality}', '${row.Mothers_Name}',
            '${row.Spouse_Name}', ${row.No_of_Children}, '${row.ID_Proof_Type}', '${row.Others_Specify}',
            '${row.ID_Card_No}', '${row.Current_HouseNo}', '${row.Permanent_HouseNo}', '${row.Current_AddressLine2}',
            '${row.Current_City}', '${row.Current_State}', ${row.Current_Pincode}, '${row.Permanent_AddressLine2}',
            '${row.Permanent_City}', '${row.Permanent_State}', ${row.Permanent_Pincode}, '${row.Training_Attended}',
            ${row.Training_Duration}, '${row.Position_Held}', ${row.Salary}, '${row.Person_Name}', '${row.RelationShip}',
            '${row.Contact_EmailId}', ${row.Contact_PhoneNo}
          )
        `;
        })
        .join("; ");

      // Extract unique divisions
      const uniqueDivisions = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_DivisionName}', '${row.status}'`
          )
        )
      );

      const divisionQueries = uniqueDivisions
        .map((division) => {
          const [companyId, branchId, divisionName, status] =
            division.split(", ");
          return `
          INSERT INTO [dbo].[paym_Division] (
            [pn_CompanyID], [BranchID], [v_DivisionName], [status]
          ) VALUES (
            ${companyId}, ${branchId}, ${divisionName}, ${status}
          )
        `;
        })
        .join("; ");

      // Extract unique departments
      const uniqueDepartments = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_DepartmentName}', '${row.status}'`
          )
        )
      );

      const departmentQueries = uniqueDepartments
        .map((department) => {
          const [companyId, branchId, departmentName, status] =
            department.split(", ");
          return `
        INSERT INTO [dbo].[paym_Department] (
          [pn_CompanyID], [pn_BranchID], [v_DepartmentName], [status]
        ) VALUES (
          ${companyId}, ${branchId}, ${departmentName}, ${status}
        )
      `;
        })
        .join("; ");

      // Extract unique designations
      const uniqueDesignations = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_DesignationName}', '${row.Authority}', '${row.status}'`
          )
        )
      );

      const designationQueries = uniqueDesignations
        .map((designation) => {
          const [companyId, branchId, designationName, Authority, status] =
            designation.split(", ");
          return `
        INSERT INTO [dbo].[paym_Designation] (
          [pn_CompanyID], [BranchID], [v_DesignationName], [Authority], [status]
        ) VALUES (
          ${companyId}, ${branchId}, ${designationName}, ${Authority}, ${status}
        )
      `;
        })
        .join("; ");

      // Extract unique grades
      const uniqueGrades = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_GradeName}', '${row.status}'`
          )
        )
      );

      const gradeQueries = uniqueGrades
        .map((grade) => {
          const [companyId, branchId, gradeName, status] = grade.split(", ");
          return `
        INSERT INTO [dbo].[paym_Grade] (
          [pn_CompanyID], [BranchID], [v_GradeName], [status]
        ) VALUES (
          ${companyId}, ${branchId}, ${gradeName}, ${status}
        )
      `;
        })
        .join("; ");

      // Extract unique shifts
      const uniqueShifts = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_ShiftName}', '${row.v_ShiftFrom}', '${row.v_ShiftTo}', '${row.status}', '${row.v_ShiftCategory}'`
          )
        )
      );

      const shiftQueries = uniqueShifts
        .map((shift) => {
          const [
            companyId,
            branchId,
            shiftName,
            shiftFrom,
            shiftTo,
            status,
            shiftCategory,
          ] = shift.split(", ");
          return `
        INSERT INTO [dbo].[paym_Shift] (
          [pn_CompanyID], [BranchID], [v_ShiftName], [v_ShiftFrom], [v_ShiftTo], [status], [v_ShiftCategory]
        ) VALUES (
          ${companyId}, ${branchId}, ${shiftName}, ${shiftFrom}, ${shiftTo}, ${status}, ${shiftCategory}
        )
      `;
        })
        .join("; ");

      // Extract unique categories
      const uniqueCategories = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_CategoryName}', '${row.status}'`
          )
        )
      );

      const categoryQueries = uniqueCategories
        .map((category) => {
          const [companyId, branchId, categoryName, status] =
            category.split(", ");
          return `
        INSERT INTO [dbo].[paym_Category] (
          [pn_CompanyID], [BranchID], [v_CategoryName], [status]
        ) VALUES (
          ${companyId}, ${branchId}, ${categoryName}, ${status}
        )
      `;
        })
        .join("; ");

      // Extract unique JobStatus
      const uniqueJobStatus = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_JobStatusName}', '${row.status}'`
          )
        )
      );

      const jobstatusQueries = uniqueJobStatus
        .map((jobstatus) => {
          const [companyId, branchId, v_JobStatusName, status] =
            jobstatus.split(", ");
          return `
        INSERT INTO [dbo].[paym_JobStatus]
           ([pn_CompanyID]
           ,[BranchID]
           ,[v_JobStatusName]
           ,[status])
     VALUES (
          ${companyId}, ${branchId}, ${v_JobStatusName}, ${status}
        )
      `;
        })
        .join("; ");

      // Extract unique levels
      const uniqueLevels = Array.from(
        new Set(
          data.map(
            (row) =>
              `${row.pn_CompanyID}, ${row.pn_BranchID}, '${row.v_LevelName}', '${row.status}'`
          )
        )
      );

      const levelQueries = uniqueLevels
        .map((level) => {
          const [companyId, branchId, levelName, status] = level.split(", ");
          return `
        INSERT INTO [dbo].[paym_Level] (
          [pn_CompanyID], [BranchID], [v_LevelName], [status]
        ) VALUES (
          ${companyId}, ${branchId}, ${levelName}, ${status}
        )
      `;
        })
        .join("; ");

      // Combine both queries
      const combinedQueries = `${divisionQueries}; ${departmentQueries}; ${designationQueries}; ${gradeQueries}; ${shiftQueries}; ${categoryQueries}; ${jobstatusQueries}; ${levelQueries}; ${employeeQueries}`;

      // Log the combined queries for debugging
      console.log("Combined Queries: ", combinedQueries);

      const response = await postRequest(ServerConfig.url, SAVE, {
        query: combinedQueries,
      });
      if (response && response.status === 200) {
        toast.info("Data saved successfully", { position: "top-center", autoClose: 1000 });
      } else {
        toast.error("Failed to save data", { position: "top-center", autoClose: 1000 });
      }
    } catch (error) {
      console.error("An error occurred:", error);
      toast.error("An error occurred: " + error.message, { position: "top-center", autoClose: 1000 });
    }
  };

  return (
    <Grid item xs={12}>
      <div style={{ backgroundColor: "#f5f5f5" }}>
        <Navbar />
        <Box height={30} />
        <Box sx={{ display: "flex" }}>
          <Sidenav />
          <Grid
            item
            xs={12}
            sm={10}
            md={9}
            lg={8}
            xl={7}
          sx={{ padding: { xs: "20px", sm: "40px" }, overflowY: "auto", margin: '0 auto' }}
          >
       
               <AppBar position="static" sx={{ width: '100%', marginTop: "40px", minHeight: "60px" }}>
                        <Toolbar sx={{ justifyContent: 'left', height: '100%' }}>
                          <Typography
                            variant="h5"
                            gutterBottom
                            sx={{ textAlign: 'left', fontWeight: 'bold', color: 'white', lineHeight: '60px' }}
                          >
                            UPLOAD EXCEL FILE
                          </Typography>
                        </Toolbar>
                      </AppBar>
            <Paper 
  elevation={3} 
  sx={{ 
    p: 3,                // padding
    display: 'flex', 
    alignItems: 'center', 
    gap: 2,              // space between items
    maxWidth: 600        // optional max width for better layout
  }}
>
  <input
    type="file"
    accept=".xlsx, .xls"
    onChange={handleFileChange}
    style={{ flexGrow: 1 }}  // allow input to grow and fill available space
  />
  <Button
    variant="contained"
    onClick={handleSave}
    disabled={data.length === 0}
  >
    Save Data
  </Button>
</Paper>
              {data.length > 0 && (
                <TableContainer component={Paper} sx={{ marginTop: "30px" }}>
                  <Table>
                    <TableHead style={{ backgroundColor: "#e3e3e3" }}>
                      <TableRow>
                        {Object.keys(data[0]).map((key) => (
                          <TableCell key={key}>{key}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.map((row, index) => (
                        <TableRow key={index}>
                          {Object.values(row).map((value, idx) => (
                            <TableCell key={idx}>{value}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
         
          </Grid>
        </Box>
      </div>
    </Grid>
  );
};

export default EmployeeBulkExcelSheetUpload;

