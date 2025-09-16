import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";
import { ClientSideRowModelModule } from "@ag-grid-community/client-side-row-model";
import { ModuleRegistry } from "@ag-grid-community/core";
import { Button, CardContent, Grid, Typography } from '@mui/material';
import ReactSelect from 'react-select';
import { ServerConfig } from '../../../../serverconfiguration/serverconfig';
import CircularProgress from '@mui/material/CircularProgress';
// or if you're using an older version of Material-UI:
// import { CircularProgress } from '@material-ui/core';
import { postRequest } from '../../../../serverconfiguration/requestcomp';
import { REPORTS, SAVE } from '../../../../serverconfiguration/controllers';
import Sidenav from "../../../Home Page-comapny/Sidenav1";
import Navbar from "../../../Home Page-comapny/Navbar1";
import './Gridstyle.css'
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import { toast } from 'react-toastify';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

function AllowanceMaster() {
  const [selectedBranches, setSelectedBranches] = useState(["all"]);
  const [selectedOption, setSelectedOption] = useState('Branch');
  const [isloggedin, setisloggedin] = useState(sessionStorage.getItem("user"));
  const [Branch, setBranch] = useState([]);
  const [savedBranches, setSavedBranches] = useState([]);
  const [Company, setCompany] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const allBranchIDs = Branch.map((e) => e.pn_BranchID);

  const initialEmptyRows = useMemo(() => {
    return Array.from({ length: 5 }, () =>
      selectedBranches.includes("all")
        ? { allowance_all: "" }
        : selectedBranches.reduce((acc, branchID) => {
            acc[`allowance_${branchID}`] = "";
            return acc;
          }, {})
    );
  }, [selectedBranches]);

  const [rowData, setRowData] = useState(initialEmptyRows);
  const [originalRowData, setOriginalRowData] = useState([]);

  useEffect(() => {
    setRowData(initialEmptyRows);
  }, [initialEmptyRows]);

  useEffect(() => {
    async function fetchBranchData() {
      if (selectedOption === 'Branch' && selectedBranches.length > 0) {
        setIsLoading(true);
        try {
          const data1 = await postRequest(ServerConfig.url, REPORTS, {
            query: `select * from paym_Company where Company_User_Id = '${isloggedin}'`,
          });

          setCompany(data1.data);

          if (data1.data.length > 0 && data1.data[0].pn_CompanyID) {
            const CompanyID = data1.data[0].pn_CompanyID;

            if (selectedBranches.includes("all")) {
              const branchData = await postRequest(ServerConfig.url, REPORTS, {
                query: `select * from paym_branch where pn_CompanyID = ${CompanyID}`,
              });
              setBranch(branchData.data);
            }
          }
        } catch (error) {
          console.error("Error fetching data:", error);
          toast.error("Error loading company data", {
            position: "top-center",
            autoClose: 1000,
          });
        } finally {
          setIsLoading(false);
        }
      }
    }

    fetchBranchData();
  }, [isloggedin, selectedOption, selectedBranches]);

  useEffect(() => {
    async function fetchAllowanceData() {
      if (!Company.length || selectedBranches.includes("all")) return;
      setIsLoading(true);
      try {
        const newData = [];
        for (let branchID of selectedBranches) {
          try {
            const response = await postRequest(ServerConfig.url, REPORTS, {
              query: `SELECT * FROM AllowanceMaster WHERE pn_CompanyID = ${Company[0].pn_CompanyID} AND pn_BranchID = ${branchID} ORDER BY d_order`,
            });
            const branchData = response.data;
            branchData.forEach((data, index) => {
              if (!newData[index]) {
                newData[index] = {};
              }
              newData[index][`allowance_${branchID}`] = data.v_EarningsName || "";
            });
          } catch (error) {
            console.error("Error fetching allowance data:", error);
          }
        }
        
        // Fill empty fields for missing branches per row
        for (const row of newData) {
          for (const branchID of selectedBranches) {
            if (branchID !== "all" && row[`allowance_${branchID}`] === undefined) {
              row[`allowance_${branchID}`] = "";
            }
          }
        }
        
        setRowData(newData);
        setOriginalRowData(JSON.parse(JSON.stringify(newData)));
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchAllowanceData();
  }, [selectedBranches, Company]);

  const branchNameMap = useMemo(() => {
    return Branch.reduce((map, branch) => {
      map[branch.pn_BranchID] = branch.BranchName;
      return map;
    }, {});
  }, [Branch]);

  const columnDefs = useMemo(() => {
    const baseColumnDef = {
      editable: true,
      flex: 1,
      headerClass: 'ag-header-cell-label',
    };
    if (selectedBranches.includes("all")) {
      return [
        {
          ...baseColumnDef,
          field: "allowance_all",
          headerName: "ALLOWANCE FOR ALL BRANCHES",
          cellStyle: { textAlign: "left" },
        },
      ];
    } else {
      return selectedBranches.map((branchID) => ({
        ...baseColumnDef,
        field: `allowance_${branchID}`,
        headerName: branchNameMap[branchID] || branchID,
        cellStyle: { textAlign: "left" },
      }));
    }
  }, [selectedBranches, branchNameMap]);

  const branchOptions = useMemo(() => {
    const options = Branch.filter((branch) => !savedBranches.includes(branch.pn_BranchID)).map((branch) => ({
      value: branch.pn_BranchID,
      label: branch.BranchName,
    }));

    if (!options.find((option) => option.value === 'all')) {
      options.unshift({ value: 'all', label: 'All branches' });
    }
    return options;
  }, [Branch, savedBranches]);

  const displayedOptions = useMemo(() => {
    if (selectedBranches.includes('all')) {
      return [{ value: 'all', label: 'All Branches' }];
    } else {
      return branchOptions.filter((opt) => selectedBranches.includes(opt.value));
    }
  }, [branchOptions, selectedBranches]);

  const handleBranchChange = (selectedOptions) => {
    if (!selectedOptions) {
      setSelectedBranches([]);
      return;
    }
    if (selectedOptions.some((option) => option.value === 'all')) {
      setSelectedBranches(['all', ...allBranchIDs]);
    } else {
      setSelectedBranches(selectedOptions.map((option) => option.value));
    }
  };

const addRow = () => {
  if (rowData.length > 0) {
    const lastRow = rowData[rowData.length - 1];
    const hasEmpty = selectedBranches.some(branchID => {
      if (branchID === "all") {
        return !lastRow.allowance_all || lastRow.allowance_all.trim() === "";
      } else {
        return !lastRow[`allowance_${branchID}`] || lastRow[`allowance_${branchID}`].trim() === "";
      }
    });
    if (hasEmpty) {
      toast.dismiss(); // prevent duplicate warning toasts
      toast.warning("Please fill in the current row before adding a new one.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }
  }

  const newRow = selectedBranches.includes("all")
    ? { allowance_all: "" }
    : selectedBranches.reduce((acc, branchID) => {
        acc[`allowance_${branchID}`] = "";
        return acc;
      }, {});
  setRowData(prev => [...prev, newRow]);
};

  const onCellValueChanged = useCallback((params) => {
    const allRowData = [];
    params.api.forEachNode((node) => allRowData.push(node.data));
    setRowData(allRowData);
  }, []);

  const fetchExistingData = async () => {
    const branchIDs = selectedBranches.includes("all") ? allBranchIDs : selectedBranches;
    const conditions = branchIDs.map(branchID => 
      `(pn_CompanyID = ${Company[0]?.pn_CompanyID} AND pn_BranchID = ${branchID})`
    ).join(" OR ");
    const query = `SELECT pn_AllowanceID, pn_BranchID, v_EarningsName, d_order 
                   FROM [dbo].[AllowanceMaster] WHERE ${conditions}`;

    try {
      const response = await postRequest(ServerConfig.url, REPORTS, { query });
      return response.data;
    } catch (error) {
      console.error("Error fetching existing data:", error);
      return [];
    }
  };

  const handlesave = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      toast.dismiss();
      
      // Filter out empty rows
      const filledRows = rowData.filter(row =>
        Object.values(row).some(val => val?.toString().trim() !== "")
      );

      if (filledRows.length === 0) {
        toast.error("No filled rows to save.", {
          position: "top-center",
          autoClose: 1000,
        });
        return;
      }

      // Check if any values have changed from original
      const hasChanges = rowData.some((row, rowIndex) => {
        if (!originalRowData[rowIndex]) return true; // New row
        
        return Object.keys(row).some(key => {
          const currentValue = row[key]?.toString().trim();
          const originalValue = originalRowData[rowIndex][key]?.toString().trim();
          return currentValue !== originalValue;
        });
      });

      if (!hasChanges) {
        toast.info("No changes detected to save.", {
          position: "top-center",
          autoClose: 1000,
        });
        return;
      }

      const branchIDs = selectedBranches.includes("all") ? allBranchIDs : selectedBranches;
      const allRowData = [];

      // Prepare data for saving
      for (let branchID of branchIDs) {
        const branchRows = filledRows.filter(row => {
          const name = selectedBranches.includes("all")
            ? row.allowance_all
            : row[`allowance_${branchID}`];
          return name?.toString().trim() !== "";
        });

        branchRows.forEach((row, index) => {
          const allowanceName = (selectedBranches.includes("all")
            ? row.allowance_all
            : row[`allowance_${branchID}`])?.toString().trim();

          if (!allowanceName) return;

          allRowData.push({
            pn_CompanyID: Company[0]?.pn_CompanyID,
            pn_BranchID: branchID,
            v_EarningsName: allowanceName,
            c_Regular: null,
            c_PF: null,
            c_ESI: null,
            c_OT: null,
            c_LOP: null,
            c_PT: null,
            payslip: null,
            status: null,
            d_order: index + 1
          });
        });
      }

      // Delete existing data first (simpler approach)
      const deleteQuery = `
        DELETE FROM [dbo].[AllowanceMaster] 
        WHERE pn_CompanyID = ${Company[0]?.pn_CompanyID}
        ${selectedBranches.includes("all") ? "" : `AND pn_BranchID IN (${selectedBranches.join(",")})`}
      `;
      await postRequest(ServerConfig.url, SAVE, { query: deleteQuery });

      // Insert all new data
      if (allRowData.length > 0) {
        const insertValues = allRowData.map(data => 
          `(${data.pn_CompanyID}, ${data.pn_BranchID}, '${data.v_EarningsName.replace(/'/g, "''")}', 
          ${data.c_Regular}, ${data.c_PF}, ${data.c_ESI}, ${data.c_OT}, 
          ${data.c_LOP}, ${data.c_PT}, ${data.payslip}, ${data.status}, ${data.d_order})`
        );

        const insertQuery = `
          INSERT INTO [dbo].[AllowanceMaster]
          ([pn_CompanyID], [pn_BranchID], [v_EarningsName], 
          [c_Regular], [c_PF], [c_ESI], [c_OT], [c_LOP], [c_PT], 
          [payslip], [status], [d_order])
          VALUES ${insertValues.join(', ')}
        `;
        await postRequest(ServerConfig.url, SAVE, { query: insertQuery });
      }

      toast.success("Allowance master saved successfully!", {
        position: "top-center",
        autoClose: 1000,
      });

      // Refresh the data after save
      const conditions = branchIDs.map(branchID => 
        `(pn_CompanyID = ${Company[0].pn_CompanyID} AND pn_BranchID = ${branchID})`
      ).join(" OR ");
      const query = `SELECT * FROM [dbo].[AllowanceMaster] WHERE ${conditions} ORDER BY d_order`;
      
      const response = await postRequest(ServerConfig.url, REPORTS, { query });
      const updatedData = response.data || [];

      // Update the grid with the fresh data
      const newRowData = [];
      updatedData.forEach((data, index) => {
        if (!newRowData[index]) {
          newRowData[index] = {};
        }
        newRowData[index][`allowance_${data.pn_BranchID}`] = data.v_EarningsName || "";
      });
      
      setRowData(newRowData);
      setOriginalRowData(JSON.parse(JSON.stringify(newRowData)));

    } catch (error) {
      console.error("Error during save:", error);
      toast.error("An error occurred while saving.", {
        position: "top-center",
        autoClose: 1000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const onGridReady = (params) => {
    params.api.sizeColumnsToFit();
  };

  return (
    <Grid container style={{ backgroundColor: "#f5f5f5" }}>
      <Grid item xs={12}>
        <Navbar />
      </Grid>
      <Grid item xs={12} sx={{ display: "flex" }}>
        <Sidenav />
        <Grid
          item
          xs={12}
          sm={10}
          md={8}
          lg={7}
          sx={{
            padding: { xs: "20px", sm: "40px" },
            overflowY: "auto",
            margin: "0 auto",
          }}
        >
          <CardContent>
            <Grid elevation={3} style={{ padding: 2, maxWidth: '970px', margin: 'auto' }}>
              <AppBar position="static" sx={{ width: '100%', marginTop: '70px', minHeight: '60px' }}>
                <Toolbar sx={{ justifyContent: 'left', height: '100%' }}>
                  <Typography variant="h5" gutterBottom sx={{ textAlign: 'left', fontWeight: 'bold', color: 'white', lineHeight: '60px' }}>
                    ALLOWANCE MASTER
                  </Typography>
                </Toolbar>
              </AppBar>

              <div>
                <ReactSelect
                  id="Branch"
                  name="Branch"
                  options={branchOptions}
                  isMulti
                  onChange={handleBranchChange}
                  value={displayedOptions}
                  styles={{
                    control: (base) => ({
                      ...base,
                      minHeight: '40px',
                      padding: '10px',
                      width: '100%',
                      flexWrap: 'wrap',
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                    }),
                    multiValue: (base) => ({
                      ...base,
                      margin: '2px',
                      textAlign: 'left',
                    }),
                    option: (base) => ({
                      ...base,
                      textAlign: 'left',
                    }),
                  }}
                />
              </div>

              <div className="ag-theme-quartz" style={{ width: '100%' }}>
                {isLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
                    <CircularProgress />
                  </div>
                ) : (
                  <>
                    <AgGridReact
                      rowData={rowData}
                                   getRowHeight={() => 33}

                      columnDefs={columnDefs}
                      onCellValueChanged={onCellValueChanged}
                      rowDragManaged={true}
                      rowDragMultiRow={true}
                      domLayout="autoHeight"
                      pagination={true}
                      paginationPageSize={10}
                      onGridReady={onGridReady}
                      style={{ width: '100%', height: '500px' }}
                      getRowStyle={params => ({
                        backgroundColor: params.node.rowIndex % 2 === 0 ? '#cde3f2' : '#ffffff',
                      })}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                      <Button variant="contained" color="primary" onClick={addRow}>
                        Add
                      </Button>
                      <Button 
                        variant="contained" 
                        color="primary" 
                        style={{ marginLeft: '10px' }} 
                        onClick={handlesave}
                        disabled={isSaving}
                      >
                        {isSaving ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </Grid>
          </CardContent>
        </Grid>
      </Grid>
    </Grid>
  );
}

export default AllowanceMaster;