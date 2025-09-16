import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css'; // Use alpine theme for consistency
import { ClientSideRowModelModule } from "@ag-grid-community/client-side-row-model";
import { ModuleRegistry } from "@ag-grid-community/core";
import { Button, Grid, Typography, Box, CircularProgress, AppBar, Toolbar } from '@mui/material'; // Import necessary MUI components
import ReactSelect from 'react-select';
import { ServerConfig } from '../../../../serverconfiguration/serverconfig';
import { postRequest }from '../../../../serverconfiguration/requestcomp';
import { REPORTS, SAVE } from '../../../../serverconfiguration/controllers';
import Sidenav from "../../../Home Page-comapny/Sidenav1";
import Navbar from "../../../Home Page-comapny/Navbar1";
import { toast } from 'react-toastify';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

function DeductionMaster() {
  const [selectedBranches, setSelectedBranches] = useState(["all"]);
  const [selectedOption, setSelectedOption] = useState('Branch');
  const [isloggedin, setisloggedin] = useState(sessionStorage.getItem("user"));
  const [Branch, setBranch] = useState([]);
  const [savedBranches, setSavedBranches] = useState([]);
  const [Company, setCompany] = useState([]);
  const allBranchIDs = Branch.map((e) => e.pn_BranchID);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // Add loading state
  const [rowData, setRowData] = useState([]); // Initialize rowData to an empty array

  useEffect(() => {
    if (selectedOption === 'Branch' && selectedBranches.length > 0) {
      async function fetchBranchData() {
        setIsLoading(true); // Start loading
        try {
          const data1 = await postRequest(ServerConfig.url, REPORTS, {
            query: `select * from paym_Company where Company_User_Id = '${isloggedin}'`,
          });

          setCompany(data1.data);
          console.log("Company data", data1.data);

          if (data1.data.length > 0 && data1.data[0].pn_CompanyID) {
            const CompanyID = data1.data[0].pn_CompanyID;

            let branchIDs = [];
            if (selectedBranches.includes("all")) {
              const branchData = await postRequest(ServerConfig.url, REPORTS, {
                query: `select * from paym_branch where pn_CompanyID = ${CompanyID}`,
              });
              branchIDs = branchData.data.map(branch => branch.pn_BranchID);
              setBranch(branchData.data);
              console.log("Branch data", branchData.data);
            } else {
              branchIDs = selectedBranches;
            }
          } else {
            console.log("No valid Company data found.");
          }
        } catch (error) {
          console.error("Error fetching data:", error);
        } finally {
          setIsLoading(false); // End loading
        }
      }

      fetchBranchData();
    }
  }, [isloggedin, selectedOption, selectedBranches]);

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
      minWidth: 290,
      headerClass: 'ag-center-header', // Use ag-center-header for consistent styling
      cellStyle: { textAlign: 'left', paddingRight: '10px' }, // Align cell text left
    };

    const columns = [];

    if (selectedBranches.includes("all")) {
      columns.push({
        ...baseColumnDef,
        field: "deduction_all",
        headerName: "DEDUCTION NAME FOR ALL BRANCHES",
      });

      columns.push({
        ...baseColumnDef,
        field: "deduction_type_all",
        headerName: "DEDUCTION TYPE FOR ALL BRANCHES",
        cellEditor: 'agSelectCellEditor',
        cellEditorParams: {
          values: ['Standard', 'Miscellaneous'],
        },
      });
    } else {
      selectedBranches.forEach(branchID => {
        columns.push({
          ...baseColumnDef,
          field: `deduction_${branchID}`,
          headerName: `${branchNameMap[branchID] || branchID} Deduction Name`,
        });

        columns.push({
          ...baseColumnDef,
          field: `deduction_type_${branchID}`,
          headerName: `${branchNameMap[branchID] || branchID} Deduction Type`,
          cellEditor: 'agSelectCellEditor',
          cellEditorParams: {
            values: ['Standard', 'Miscellaneous'],
          },
        });
      });
    }

    return columns;
  }, [selectedBranches, branchNameMap]);


  useEffect(() => {
    const fetchDeductionData = async () => {
      setIsLoading(true); // Start loading

      // Calculate initialEmptyRows here, inside the useEffect
      const initialEmptyRows = Array.from({ length: 5 }, () =>
        selectedBranches.includes("all")
          ? { deduction_all: "", deduction_type_all: "" }
          : selectedBranches.reduce((acc, branchID) => {
            acc[`deduction_${branchID}`] = "";
            acc[`deduction_type_${branchID}`] = "";
            return acc;
          }, {})
      );

      setRowData(initialEmptyRows); // Initialize rowData with the calculated initial rows

      if (selectedBranches.includes("all")) {
        setIsLoading(false); // Stop loading if "All branches" is selected
        return;
      }

      for (let branchID of selectedBranches) {
        try {
          const response = await postRequest(ServerConfig.url, REPORTS, {
            query: `SELECT * FROM DeductionMaster WHERE pn_CompanyID = ${Company[0].pn_CompanyID} AND pn_BranchID = ${branchID}`,
          });

          const branchData = response.data;
          setRowData(prevRowData => { // Use functional update
            const newData = [...prevRowData];
            branchData.forEach((data, index) => {
              if (index < newData.length) {
                newData[index][`deduction_${branchID}`] = data.v_DeductionName || "";
                newData[index][`deduction_type_${branchID}`] = data.v_DeductionType || "";
              } else {
                const newRow = {
                  [`deduction_${branchID}`]: data.v_DeductionName || "",
                  [`deduction_type_${branchID}`]: data.v_DeductionType || "",
                };
                selectedBranches.forEach((id) => {
                  if (id !== branchID) {
                    newRow[`deduction_${id}`] = "";
                    newRow[`deduction_type_${id}`] = "";
                  }
                });
                newData.push(newRow);
              }
            });
            return newData;
          });
        } catch (error) {
          console.error("Error fetching deduction data:", error);
        }
      }

      setIsLoading(false); // Stop loading
    };

    if (Company.length > 0) { // Ensure Company data is available
      fetchDeductionData();
    }
  }, [selectedBranches, Company]);


  const branchOptions = useMemo(() => {
    const options = Branch
      .filter((branch) => !savedBranches.includes(branch.pn_BranchID))
      .map((branch) => ({
        value: branch.pn_BranchID,
        label: branch.BranchName,
      }));

    if (!options.find(option => option.value === 'all')) {
      options.unshift({ value: 'all', label: 'All branches' });
    }

    return options;
  }, [Branch, savedBranches]);

  const handleBranchChange = (selectedOptions) => {
    if (selectedOptions.some((option) => option.value === 'all')) {
      setSelectedBranches(['all', ...allBranchIDs]);
    } else {
      setSelectedBranches(selectedOptions.map((option) => option.value));
    }
  };

  const displayedOptions = useMemo(() => {
    if (selectedBranches.includes('all')) {
      return [{ value: 'all', label: 'All branches' }];
    } else {
      return branchOptions.filter(opt => selectedBranches.includes(opt.value));
    }
  }, [selectedBranches, branchOptions]);

  const addRow = () => {
    const currentRow = rowData[rowData.length - 1];
    const hasEmptyFields = selectedBranches.includes("all")
      ? !currentRow.deduction_all || currentRow.deduction_all.toString().trim() === "" ||
      !currentRow.deduction_type_all || currentRow.deduction_type_all.toString().trim() === ""
      : selectedBranches.some(branchID =>
        !currentRow[`deduction_${branchID}`] || currentRow[`deduction_${branchID}`].toString().trim() === "" ||
        !currentRow[`deduction_type_${branchID}`] || currentRow[`deduction_type_${branchID}`].toString().trim() === ""
      );
    if (hasEmptyFields) {
      toast.dismiss();
      toast.warning("Please fill all fields in the current row before adding a new one.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }
    const newRow = selectedBranches.includes("all")
      ? { deduction_all: "", deduction_type_all: "" }
      : selectedBranches.reduce((acc, branchID) => {
        acc[`deduction_${branchID}`] = "";
        acc[`deduction_type_${branchID}`] = "";
        return acc;
      }, {});
    setRowData(prevRowData => [...prevRowData, newRow]);
  };

  const onCellValueChanged = useCallback((event) => {
    console.log("Updated Row:", event.data);

    const allRowData = [];
    event.api.forEachNode((node) => {
      allRowData.push(node.data);
    });

    console.log("All Row Data:", allRowData);
  }, []);

  const fetchDeductionData = async () => {
    try {
      for (let branchID of allBranchIDs) {
        const response = await postRequest(ServerConfig.url, REPORTS, {
          query: `SELECT * FROM DeductionMaster WHERE pn_CompanyID = ${Company[0].pn_CompanyID} AND pn_BranchID = ${branchID}`
        });
        console.log(`Data for Branch ID ${branchID}:`, response.data);
      }
    } catch (error) {
      console.error("Error fetching deduction data:", error);
    }
  };

const fetchExistingData = async () => {
  const branchIDs = selectedBranches.includes("all") ? allBranchIDs : selectedBranches;
  const conditions = branchIDs.map(branchID => 
    `(pn_CompanyID = ${Company[0]?.pn_CompanyID} AND pn_BranchID = ${branchID})`
  ).join(" OR ");
  const query = `SELECT pn_DeductionID, pn_BranchID, v_DeductionName, v_DeductionType, d_order 
                 FROM [dbo].[DeductionMaster] WHERE ${conditions}`;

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

    // Fetch existing data for comparison
    const existingRowData = await fetchExistingData();
    const branchIDs = selectedBranches.includes("all") ? allBranchIDs : selectedBranches;
    let hasChanges = false;
    const allRowData = [];

    // Check for actual changes
    for (let branchID of branchIDs) {
      const branchRows = filledRows.filter(row => {
        const name = selectedBranches.includes("all")
          ? row.deduction_all
          : row[`deduction_${branchID}`];
        return name?.toString().trim() !== "";
      });

      for (let [index, row] of branchRows.entries()) {
        const deductionName = (selectedBranches.includes("all")
          ? row.deduction_all
          : row[`deduction_${branchID}`])?.toString().trim();
        
        const deductionType = (selectedBranches.includes("all")
          ? row.deduction_type_all
          : row[`deduction_type_${branchID}`])?.toString().trim();

        if (!deductionName || !deductionType) continue;

        // Find existing record (if any)
        const existingRecord = existingRowData.find(existing => 
          existing.pn_BranchID === branchID &&
          existing.v_DeductionName === deductionName
        );

        // Check if this is a new record or has changes
        if (!existingRecord || existingRecord.v_DeductionType !== deductionType) {
          hasChanges = true;
        }

        allRowData.push({
          pn_CompanyID: Company[0]?.pn_CompanyID,
          pn_BranchID: branchID,
          v_DeductionName: deductionName,
          v_DeductionType: deductionType,
          c_Regular: null,
          status: null,
          d_order: index + 1,
          pn_DeductionID: existingRecord?.pn_DeductionID
        });
      }
    }

    // If no changes detected
    if (!hasChanges) {
      toast.info("Please update at least one field before saving.", {
        position: "top-center",
        autoClose: 1000,
      });
      return;
    }

    // Separate inserts and updates
    const insertValues = [];
    const updateQueries = [];

    allRowData.forEach(data => {
      const safeName = data.v_DeductionName.replace(/'/g, "''");
      const safeType = data.v_DeductionType.replace(/'/g, "''");

      if (data.pn_DeductionID) {
        // Only update if the type has changed
        const existingRecord = existingRowData.find(r => r.pn_DeductionID === data.pn_DeductionID);
        if (existingRecord && existingRecord.v_DeductionType !== data.v_DeductionType) {
          updateQueries.push(`
            UPDATE [dbo].[DeductionMaster]
            SET v_DeductionType = '${safeType}',
                d_order = ${data.d_order}
            WHERE pn_DeductionID = ${data.pn_DeductionID}
          `);
        }
      } else {
        insertValues.push(
          `(${data.pn_CompanyID}, ${data.pn_BranchID}, '${safeName}', '${safeType}', 
          ${data.c_Regular}, ${data.status}, ${data.d_order})`
        );
      }
    });

    // Execute updates first
    for (const query of updateQueries) {
      await postRequest(ServerConfig.url, SAVE, { query });
    }

    // Then execute inserts
    if (insertValues.length > 0) {
      const insertQuery = `
        INSERT INTO [dbo].[DeductionMaster]
        ([pn_CompanyID], [pn_BranchID], [v_DeductionName], [v_DeductionType], 
        [c_Regular], [status], [d_order])
        VALUES ${insertValues.join(', ')}
      `;
      await postRequest(ServerConfig.url, SAVE, { query: insertQuery });
    }

    // Show success message only if we made changes
    if (updateQueries.length > 0 || insertValues.length > 0) {
      toast.success("Deduction master saved successfully!", {
        position: "top-center",
        autoClose: 1000,
      });
    }

    // Refresh the data after save
    await fetchDeductionData();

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
  }; return (
    <Grid container style={{ backgroundColor: '#f5f5f5' }}>
      <Grid item xs={12}>
        <Navbar />
      </Grid>
      <Grid item xs={12} sx={{ display: "flex" }}>
        <Sidenav />
        <Grid
          item xs={12} sm={10} md={8} lg={7} sx={{ padding: { xs: "20px", sm: "40px" }, overflowY: "auto", margin: '0 auto' }}
        >
          < AppBar position="static" sx={{ width: '100%', marginTop: "70px", minHeight: "60px" }}>
            <Toolbar sx={{ justifyContent: 'left', height: '100%' }}>
              <Typography
                variant="h5"
                gutterBottom
                sx={{ textAlign: 'left', fontWeight: 'bold', color: 'white', lineHeight: '60px' }}
              >
                DEDUCTION MASTER
               </Typography>
            </Toolbar>
          </AppBar>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {/* Common Container */}
            <div style={{
              width: "100%",
              maxWidth: "970px",
              // Add border and background to the container
              border: '1px solid #ccc',
              borderRadius: '4px',
              overflow: 'hidden', // Ensure rounded corners are respected
            }}>
              <div style={{ position: "relative" }}>
                {branchOptions.length > 0 && (
                  <label
                    htmlFor="Branch"
                    style={{ position: "absolute", top: "-10px", left: "10px", backgroundColor: "white", padding: "0 4px", zIndex: 1 }}>
                  </label>
                )}

                <ReactSelect
                  id="Branch"
                  name="Branch"
                  options={branchOptions}
                  isMulti
                  onChange={handleBranchChange}
                  value={displayedOptions}
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      minHeight: state.hasValue ? "auto" : "40px",
                      padding: "10px",
                      width: "100%",
                      flexWrap: "wrap",
                      // Remove border
                      border: 'none',
                      // Remove shadow
                      boxShadow: 'none',
                      //Remove background
                      backgroundColor: 'white',
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "flex-start",
                      textAlign: "left",
                    }),
                    multiValue: (base) => ({
                      ...base,
                      margin: "2px",
                      textAlign: "left",
                    }),
                    option: (base, state) => ({
                      ...base,
                      textAlign: "left",
                    }),
                    menu: base => ({
                      ...base,
                      borderRadius: 0,
                      border: 'none',
                      boxShadow: 'none',
                    }),
                    menuList: base => ({
                      ...base,
                      padding: 0,
                    }),
                  }}
                />
              </div>
              <div
                className="ag-theme-alpine"
                style={{
                  width: '100%',
                  overflowY: 'auto',
                  // Remove border
                  border: 'none',
                  // Remove shadow
                  boxShadow: 'none',
                  // Remove background
                  backgroundColor: 'transparent',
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
                    rowData={rowData}
                    columnDefs={columnDefs}
                    onCellValueChanged={onCellValueChanged}
                    rowDragManaged={true}
                    rowDragMultiRow={true}
                    domLayout="autoHeight"
                    pagination={true}
                                  getRowHeight={() => 33}

                    paginationPageSize={10}
                    paginationPageSizeSelector={[5, 10, 25]}
                    onGridReady={onGridReady}
                    getRowStyle={params => ({
                      backgroundColor: params.node.rowIndex % 2 === 0 ? '#cde3f2' : '#ffffff'
                    })}
                  />
                )}
              </div>
            </div>
            <Box display="flex" justifyContent="flex-end">
              <Button variant="contained" color="primary" onClick={addRow} sx={{ mr: 1 }}>
                Add
              </Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handlesave}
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
}

export default DeductionMaster;
