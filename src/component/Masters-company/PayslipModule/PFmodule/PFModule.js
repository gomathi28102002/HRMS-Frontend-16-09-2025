import React, { useState, useEffect } from 'react';
import { Button, Grid, Typography, Box, CircularProgress, AppBar, Toolbar } from '@mui/material';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';
import { postRequest } from '../../../../serverconfiguration/requestcomp';
import { ServerConfig } from '../../../../serverconfiguration/serverconfig';
import { REPORTS } from '../../../../serverconfiguration/controllers';
import { toast } from 'react-toastify';
import Sidenav from "../../../Home Page-comapny/Sidenav1";
import Navbar from "../../../Home Page-comapny/Navbar1";

const PFvalues = () => {
  const [isloggedin, setIsLoggedIn] = useState(sessionStorage.getItem('user'));
  const [company, setCompany] = useState([]);
  const [rowData, setRowData] = useState([
    { id: 1, label: 'Effective Month From', value: '' },
    { id: 2, label: 'Effective From Year', value: '' },
    { id: 3, label: 'PF Contribution (%)', value: '' },
    { id: 4, label: 'Max Ceiling', value: '' },
    { id: 5, label: 'Inc Earnings for PF value below ceiling', value: '' },
    { id: 6, label: 'EPF Contribution (%)', value: '' },
    { id: 7, label: 'Upper Limit', value: '' },
    { id: 8, label: 'EPS Contribution (%)', value: '' },
    { id: 9, label: 'Eligibility Amount', value: '' },
    { id: 10, label: 'Admin Charges (%)', value: '' },
    { id: 11, label: 'Rounding Options', value: '' },
  ]);
  const [originalRowData, setOriginalRowData] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const handleCellValueChange = (params) => {
    setRowData((prevData) =>
      prevData.map((row) => (row.id === params.data.id ? { ...row, value: params.data.value } : row))
    );
  };

  const columns = [
    {
      headerName: 'FIELD',
      field: 'label',
      flex: 1,
      minWidth: 150,
      sortable: true,
      cellStyle: { textAlign: 'left', paddingRight: '10px' },
      headerClass: 'ag-center-header',
    },
    {
      headerName: 'VALUE',
      field: 'value',
      editable: true,
      flex: 1,
      minWidth: 150,
      valueFormatter: (params) => {
        if (!params || !params.data) return '';
        if (params.data.label.includes('%')) {
          const value = parseFloat(params.value);
          return isNaN(value) ? '' : `${value}%`;
        }
        if (params.data.label === 'Effective From Year') {
          return parseInt(params.value, 10) || '';
        }
        const value = parseFloat(params.value);
        return !isNaN(value) ? value.toFixed(2) : params.value;
      },
      valueParser: (params) => {
        if (!params.newValue) return null;
        const numericValue = parseFloat(params.newValue);
        return isNaN(numericValue) ? 0 : numericValue;
      },
      cellStyle: { 
        textAlign: 'left',
        paddingLeft: '10px'
      },
      cellEditorSelector: (params) => {
        if (params.data.label === 'Effective From Year') {
          const currentYear = new Date().getFullYear();
          const years = Array.from({ length: 20 }, (_, i) => currentYear - i);
          return { component: 'agSelectCellEditor', params: { values: years } };
        }
        if (params.data.label === 'Effective Month From') {
          return { component: 'agSelectCellEditor', params: { values: months } };
        }
        if (params.data.label === 'Max Ceiling' || params.data.label === 'Inc Earnings for PF value below ceiling') {
          return { component: 'agSelectCellEditor', params: { values: ['Yes', 'No'] } };
        }
        if (params.data.label === 'Rounding Options') {
          return { component: 'agSelectCellEditor', params: { values: ['Rounded to Next Rupee', 'Round to Nearest Rupee'] } };
        }
        return null;
      },
      headerClass: 'ag-center-header',
    },
  ];

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const companyResponse = await postRequest(ServerConfig.url, REPORTS, {
          query: `SELECT * FROM paym_Company WHERE Company_User_Id = '${isloggedin}'`,
        });

        const companyData = companyResponse.data || [];
        setCompany(companyData);

        if (companyData.length > 0) {
          const pfSettingsQuery = `
            SELECT * FROM [dbo].[PF_Settings] 
            WHERE pn_CompanyID = ${companyData[0].pn_CompanyID}
          `;
          const pfResponse = await postRequest(ServerConfig.url, REPORTS, { query: pfSettingsQuery });
          const pfData = pfResponse.data || [];

          if (pfData.length > 0) {
            const updatedRowData = rowData.map((row) => {
              const columnMapping = {
                'Effective Month From': 'Effective_Month_From',
                'Effective From Year': 'Effective_From_Year',
                'PF Contribution (%)': 'PF_Contribution(%)',
                'Max Ceiling': 'Max_Ceiling',
                'Inc Earnings for PF value below ceiling': 'PF_below_ceiling',
                'EPF Contribution (%)': 'EPF_Contribution(%)',
                'Upper Limit': 'Upper_Limit',
                'EPS Contribution (%)': 'FPF_Contribution(%)',
                'Eligibility Amount': 'Eligibility_Amount',
                'Admin Charges (%)': 'Admin_Charges(%)',
                'Rounding Options': 'Rounding_Options',
              };

              const dbColumn = columnMapping[row.label] || '';
              return {
                ...row,
                value: pfData[0][dbColumn] || '',
              };
            });
            setRowData(updatedRowData);
            setOriginalRowData(JSON.parse(JSON.stringify(updatedRowData)));
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data. Please try again.', {
          position: "top-center",
          autoClose: 1000,
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (isloggedin) fetchData();
  }, [isloggedin]);

  const hasChanges = () => {
    if (originalRowData.length === 0) return true; // New record
    return rowData.some((row, index) => {
      return row.value !== originalRowData[index].value;
    });
  };

const handleSave = async () => {
  setIsSaving(true);
  try {
    toast.dismiss();
    
    // Check if any required field is empty
    const requiredFields = [
      'Effective Month From',
      'Effective From Year',
      'PF Contribution (%)',
      'EPF Contribution (%)',
      'EPS Contribution (%)',
      'Admin Charges (%)'
    ];

    const emptyRequiredFields = rowData.filter(row => 
      requiredFields.includes(row.label) && 
      (row.value === '' || row.value === null || row.value === undefined)
    );

    if (emptyRequiredFields.length > 0) {
      toast.error("Please fill all required fields before saving.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    // Check if any value has changed from original
    const hasChanges = rowData.some(
      (row, index) => row.value !== originalRowData[index]?.value
    );

    if (!hasChanges) {
      toast.info("No changes detected to save.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    const data = rowData.reduce((acc, row) => {
      acc[row.label] = row.value;
      return acc;
    }, {});

    const checkQuery = `
      SELECT COUNT(*) as count FROM [dbo].[PF_Settings] 
      WHERE pn_CompanyID = ${company[0].pn_CompanyID}
    `;
    const checkResponse = await postRequest(ServerConfig.url, REPORTS, {
      query: checkQuery,
    });
    const existingDataCount = checkResponse.data[0]?.count || 0;

    let query;
    if (existingDataCount > 0) {
      query = `
        UPDATE [dbo].[PF_Settings]
        SET
          Effective_Month_From = ${data["Effective Month From"] ? `'${data["Effective Month From"]}'` : "NULL"},
          Effective_From_Year = ${data["Effective From Year"] ? parseInt(data["Effective From Year"], 10) : "NULL"},
          [PF_Contribution(%)] = ${data["PF Contribution (%)"] !== undefined && data["PF Contribution (%)"] !== "" 
            ? parseFloat(data["PF Contribution (%)"]) : "NULL"},
          Max_Ceiling = ${data["Max Ceiling"] ? `'${data["Max Ceiling"]}'` : "NULL"},
          PF_below_ceiling = ${data["Inc Earnings for PF value below ceiling"] 
            ? `'${data["Inc Earnings for PF value below ceiling"]}'` : "NULL"},
          [EPF_Contribution(%)] = ${data["EPF Contribution (%)"] !== undefined && data["EPF Contribution (%)"] !== "" 
            ? parseFloat(data["EPF Contribution (%)"]) : "NULL"},
          Upper_Limit = ${data["Upper Limit"] !== undefined && data["Upper Limit"] !== "" 
            ? parseInt(data["Upper Limit"], 10) : "NULL"},
          [EPS_Contribution(%)] = ${data["EPS Contribution (%)"] !== undefined && data["EPS Contribution (%)"] !== "" 
            ? parseFloat(data["EPS Contribution (%)"]) : "NULL"},
          Eligibility_Amount = ${data["Eligibility Amount"] !== undefined && data["Eligibility Amount"] !== "" 
            ? parseInt(data["Eligibility Amount"], 10) : "NULL"},
          [Admin_Charges(%)] = ${data["Admin Charges (%)"] !== undefined && data["Admin Charges (%)"] !== "" 
            ? parseFloat(data["Admin Charges (%)"]) : "NULL"},
          Rounding_Options = ${data["Rounding Options"] ? `'${data["Rounding Options"]}'` : "NULL"}
        WHERE pn_CompanyID = ${company[0].pn_CompanyID}
      `;
    } else {
      query = `
        INSERT INTO [dbo].[PF_Settings] 
        (
          pn_CompanyID, Effective_Month_From, Effective_From_Year, [PF_Contribution(%)], 
          Max_Ceiling, PF_below_ceiling, [EPF_Contribution(%)], Upper_Limit, [EPS_Contribution(%)], 
          Eligibility_Amount, [Admin_Charges(%)], Rounding_Options
        ) 
        VALUES 
        (
          ${company[0].pn_CompanyID}, 
          ${data["Effective Month From"] ? `'${data["Effective Month From"]}'` : "NULL"}, 
          ${data["Effective From Year"] ? parseInt(data["Effective From Year"], 10) : "NULL"}, 
          ${data["PF Contribution (%)"] !== undefined && data["PF Contribution (%)"] !== "" 
            ? parseFloat(data["PF Contribution (%)"]) : "NULL"}, 
          ${data["Max Ceiling"] ? `'${data["Max Ceiling"]}'` : "NULL"}, 
          ${data["Inc Earnings for PF value below ceiling"] 
            ? `'${data["Inc Earnings for PF value below ceiling"]}'` : "NULL"}, 
          ${data["EPF Contribution (%)"] !== undefined && data["EPF Contribution (%)"] !== "" 
            ? parseFloat(data["EPF Contribution (%)"]) : "NULL"}, 
          ${data["Upper Limit"] !== undefined && data["Upper Limit"] !== "" 
            ? parseInt(data["Upper Limit"], 10) : "NULL"}, 
          ${data["EPS Contribution (%)"] !== undefined && data["EPS Contribution (%)"] !== "" 
            ? parseFloat(data["EPS Contribution (%)"]) : "NULL"}, 
          ${data["Eligibility Amount"] !== undefined && data["Eligibility Amount"] !== "" 
            ? parseInt(data["Eligibility Amount"], 10) : "NULL"}, 
          ${data["Admin Charges (%)"] !== undefined && data["Admin Charges (%)"] !== "" 
            ? parseFloat(data["Admin Charges (%)"]) : "NULL"}, 
          ${data["Rounding Options"] ? `'${data["Rounding Options"]}'` : "NULL"}
        )
      `;
    }

    await postRequest(ServerConfig.url, REPORTS, { query });

    if (existingDataCount > 0) {
      toast.success("PF settings updated successfully!", {
        position: "top-center",
        autoClose: 1000,
      });
    } else {
      toast.success("PF settings saved successfully!", {
        position: "top-center",
        autoClose: 1000,
      });
    }

    // Refresh the data after saving
    const pfResponse = await postRequest(ServerConfig.url, REPORTS, { 
      query: `SELECT * FROM [dbo].[PF_Settings] WHERE pn_CompanyID = ${company[0].pn_CompanyID}` 
    });
    const pfData = pfResponse.data || [];
    
    if (pfData.length > 0) {
      const updatedRowData = rowData.map((row) => {
        const columnMapping = {
          'Effective Month From': 'Effective_Month_From',
          'Effective From Year': 'Effective_From_Year',
          'PF Contribution (%)': 'PF_Contribution(%)',
          'Max Ceiling': 'Max_Ceiling',
          'Inc Earnings for PF value below ceiling': 'PF_below_ceiling',
          'EPF Contribution (%)': 'EPF_Contribution(%)',
          'Upper Limit': 'Upper_Limit',
          'EPS Contribution (%)': 'EPS_Contribution(%)',
          'Eligibility Amount': 'Eligibility_Amount',
          'Admin Charges (%)': 'Admin_Charges(%)',
          'Rounding Options': 'Rounding_Options',
        };

        const dbColumn = columnMapping[row.label];
        const dbValue = pfData[0][dbColumn];
        
        return {
          ...row,
          value: dbValue !== null && dbValue !== undefined ? dbValue : '',
        };
      });

      setRowData(updatedRowData);
      setOriginalRowData(updatedRowData.map(row => ({ ...row })));
    }

  } catch (error) {
    console.error("Error saving or updating data:", error);
    toast.error("Failed to save PF settings.", {
      position: "top-center",
      autoClose: 1000,
    });
  } finally {
    setIsSaving(false);
  }
};
  return (
    <Grid container style={{ backgroundColor: '#f5f5f5' }}>
      <Grid item xs={12}>
        <Navbar />
      </Grid>
      <Grid item xs={12} sx={{ display: "flex" }}>
        <Sidenav />
        <Grid
          item xs={12} sm={10} md={8} lg={7} sx={{ padding: { xs: "20px", sm: "40px" }, overflowY: "auto", margin: '0 auto' }}
        >
          <AppBar position="static" sx={{ width: '100%', marginTop: "70px", minHeight: "60px" }}>
            <Toolbar sx={{ justifyContent: 'left', height: '100%' }}>
              <Typography
                variant="h5"
                gutterBottom
                sx={{ textAlign: 'left', fontWeight: 'bold', color: 'white', lineHeight: '60px' }}
              >
                PF SETTINGS
              </Typography>
            </Toolbar>
          </AppBar>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <div
              className="ag-theme-alpine"
              style={{
                width: '100%',
                overflowY: 'auto',
              }}
            >
              {isLoading ? (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    width: '100%',
                    padding: 0,
                    margin: 0,
                  }}
                >
                  <CircularProgress />
                </Box>
              ) : (
                <AgGridReact
                  columnDefs={columns}
                  rowData={rowData}
                                getRowHeight={() => 33}

                  domLayout="autoHeight"
                  onCellValueChanged={handleCellValueChange}
                  getRowStyle={params => ({
                    backgroundColor: params.node.rowIndex % 2 === 0 ? '#cde3f2' : '#ffffff'
                  })}
                />
              )}
            </div>
            <Box display="flex" justifyContent="flex-end">
              <Button
                variant="contained"
                color="primary"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Grid>
  );
};

export default PFvalues;