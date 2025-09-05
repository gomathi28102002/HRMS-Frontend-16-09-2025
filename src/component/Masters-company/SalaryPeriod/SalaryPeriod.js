import React, { useState, useEffect } from "react";
import { postRequest } from "../../../serverconfiguration/requestcomp";
import { ServerConfig } from "../../../serverconfiguration/serverconfig";
import { REPORTS } from "../../../serverconfiguration/controllers";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Card, CardContent, MenuItem, Select, FormControl, InputLabel, Grid, Typography, TextField, Button } from "@mui/material";



const SalaryPeriod = () => {
    const [isloggedin] = useState(sessionStorage.getItem("user"));
    const [company, setCompany] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState("");
    const [branches, setBranches] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState("");
    const [periodCode, setPeriodCode] = useState(""); 
    const [selectedDate, setSelectedDate] = useState(null);
    



  useEffect(() => {
    async function fetchCompanyData() {
      if (isloggedin) {
        try {
          const data = await postRequest(ServerConfig.url, REPORTS, {
            query: `SELECT * FROM paym_Company WHERE Company_User_Id = '${isloggedin}'`,
          });
          setCompany(data.data);
        } catch (error) {
          console.error("Error fetching company data:", error);
        }
      }
    }
    fetchCompanyData();
  }, [isloggedin]);

  // Fetch Branch Data (Independent of selectedCompany)
  useEffect(() => {
    async function fetchBranchData() {
      try {
        const data = await postRequest(ServerConfig.url, REPORTS, {
          query: `SELECT * FROM paym_branch where pn_CompanyID = ${company[0].pn_CompanyID}`, 
        });
        setBranches(data.data);
      } catch (error) {
        console.error("Error fetching branch data:", error);
      }
    }
    fetchBranchData();
  }, [company]);

  const currentYear = new Date().getFullYear();
const years = Array.from({ length: 11 }, (_, i) => (currentYear - 5 + i).toString()); // 5 years before and after current year
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(0, i).toLocaleString("default", { month: "long" })
);


 return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "24px" }}>
      <Card style={{ maxWidth: "600px", width: "100%", textAlign: "center", padding: "16px" }}>
        <CardContent>
          {/* Display Company Name at the top center */}
          {company.length > 0 && (
            <Typography variant="h5" marginBottom= "5px">
              {company[0].CompanyName} {/* Display the first company name */}
            </Typography>
          )}

          <Grid container spacing={2}>
            {/* Branch Dropdown */}
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Select Branch</InputLabel>
                <Select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  label="Select Branch"
                >
                  <MenuItem value="">Select Branch</MenuItem>
                  {branches.map((branch) => (
                    <MenuItem key={branch.pn_BranchID} value={branch.pn_BranchID}>
                      {branch.BranchName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Accessing Side Dropdown */}
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Select Accessing Side</InputLabel>
                <Select label="Select Accessing Side">
                  <MenuItem value="Both">Both</MenuItem>
                  <MenuItem value="Branch Side">Branch Side</MenuItem>
                </Select>
              </FormControl>
            </Grid>

       <Grid item xs={12} sm={6}>
        <FormControl fullWidth>
          <InputLabel>Select Month</InputLabel>
          <Select label="Select Month">
            {months.map((month) => (
              <MenuItem key={month} value={month}>
                {month}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>

 <Grid item xs={12} sm={6}>
        <FormControl fullWidth>
          <InputLabel>Select Year</InputLabel>
          <Select label="Select Year">
            {years.map((year) => (
              <MenuItem key={year} value={year}>
                {year}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>
      <Grid item xs={12} sm={12}>
       <TextField label= "Type period code" variant="outlined"/>
      </Grid>
        <Grid item xs={12} sm={12}>
          <Button variant='contained' >SAVE</Button>
        </Grid>
          </Grid>
        </CardContent>
      </Card>
    </div>
  );
};

export default SalaryPeriod;
