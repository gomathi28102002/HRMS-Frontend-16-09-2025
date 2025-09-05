import React, { useState } from "react";
import {
  Grid,
  Button,
  TextField,
  Paper,
  Typography,
  Box,
  AppBar,
  Container,
} from "@mui/material";
import { UserContext } from "./UserContext";
import { useContext } from "react";
import { ServerConfig } from "../../serverconfiguration/serverconfig";

import { postRequest, getRequest } from "../../serverconfiguration/requestcomp";
import { BRANCHLOGIN, COMPANYLOGIN, PAYMCOMPANIES } from "../../serverconfiguration/controllers";
import { PAYMBRANCHES } from "../../serverconfiguration/controllers";
import { useNavigate } from "react-router-dom";
import { connect } from "react-redux";

import { setUser } from "../../reduxcomp/actions/actionfunctions";
import { encryptData } from "./encryption";
import {
  EMPLOYEELOGIN,
  PAYMEMPLOYEE,
} from "../../serverconfiguration/controllers";
import paymicon from '../../../src/images/Asset.jpeg';

import login from '../../../src/images/Login.jpeg';
import { padding } from "@mui/system";
// import icon from './images/assest-icon.png'

function LoginOthers(props) {
  const [username, setUsername] = useState("");
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loginType, setLoginType] = useState("select");
  //const [loggedIn,isLoggedIn]=useState(false)
  const changeState = (status) => {
    props.isLoggedIn(status);
  };
  const handleUsernameChange = (event) => {
    setUsername(event.target.value);
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
  };

  const handleSubmit = (event) => {
   if(!loginType)  return;
   
    event.preventDefault();
    console.log("Username:", username);
    console.log("Password:", password);
    console.log("LoginType:", loginType);
  
    // if (loginType == "Company") {
      
    //   postRequest(ServerConfig.url, COMPANYLOGIN, { username, password })
    //   .then((e) => {
    //     console.log(e);
    //     sessionStorage.setItem("jwt", e.data.message);
    //     console.log( sessionStorage.setItem("jwt", e.data.message));

    //     changeState(true);
    //     sessionStorage.setItem("user", username);

        
    //     setError("");
    //    // getRequest(ServerConfig.url, PAYMCOMPANIES).then((e) => {
    //       // var COMPANYdet = e.data.filter((s) => s.companyUserId == username);
    //       // console.log("Companydet", COMPANYdet);
    //       // props.dispatch(
    //       //   setUser({
    //       //     // branch: branchdet[0].pnBranchId,
    //       //     company: COMPANYdet[0].pnCompanyId,
    //       //   })
    //       // );
    //       // sessionStorage.setItem(
    //       //   "branch",
    //       //   encryptData(branchdet[0].pnBranchId)
    //       // );
    //     //   sessionStorage.setItem(
    //     //     "company",
    //     //     encryptData(COMPANYdet[0].pnCompanyId)
    //     //   );
    //     // });
    //   })
    //   .catch(() => {
    //     setError("Invalid username or password");
    //   });
    // } 
    if (loginType === "Company") {
  postRequest(ServerConfig.url, COMPANYLOGIN, { username, password })
    .then((e) => {
      
      navigate('/Homepage1');
      console.log("Login Response:", e);
      // Store token
      sessionStorage.setItem("jwt", e.data.token);
      sessionStorage.setItem("user", username);

      // Set state
      // changeState(true);
      setError("");

      // Store company ID if needed
      // const companyId = e.data.userData?.pn_CompanyID;
      // if (companyId) {
      //   sessionStorage.setItem("company", encryptData(companyId));
      //   // Dispatch to redux store if needed
      //   props.dispatch(
      //     setUser({
      //       company: companyId
      //     })
      //   );
      // }
     
    })
    .catch(() => {
      setError("Invalid username or password");
    });
}

    else if (loginType == "Branch") {
      sessionStorage.setItem("role", "branchmanager");
      postRequest(ServerConfig.url, BRANCHLOGIN, { username, password })
        .then((e) => {
          // console.log(e);

         sessionStorage.setItem("jwt", e.data.message);
          
          // changeState(true);
         sessionStorage.setItem("user", username);

        //  setError("");
          navigate("/HomePage");
        //   getRequest(ServerConfig.url, PAYMBRANCHES).then((e) => {
        //     var branchdet = e.data.filter((s) => s.branchUserId == username);
        //     console.log(branchdet);
        //     props.dispatch(
        //       setUser({
        //         branch: branchdet[0].pnBranchId,
        //         company: branchdet[0].pnCompanyId,
        //       })
        //     );
        //     sessionStorage.setItem(
        //       "branch",
        //       encryptData(branchdet[0].pnBranchId)
        //     );
        //     sessionStorage.setItem(
        //       "company",
        //       encryptData(branchdet[0].pnCompanyId)
        //     );
        //   });
        // })
     //   .catch(() => {
          setError("Invalid username or password");
        });
    } else {
      console.log("employee");
      postRequest(ServerConfig.url, EMPLOYEELOGIN, { username, password })
        .then((e) => {
        //  console.log(e);
          sessionStorage.setItem("jwt", e.data.message);

         // changeState(true);
          sessionStorage.setItem("user", username);
          
        //  navigate("/HomePage2");

        //  setError("");
          getRequest(ServerConfig.url, PAYMEMPLOYEE).then((e) => {
            var branchdet = e.data.filter((s) => s.employeeCode == username);
            if (branchdet[0].role == 1) {
              sessionStorage.setItem("role", "hr");
            } else if (branchdet[0].role == 4) {
              navigate("/HomePage2");
              sessionStorage.setItem("role", "employee");
            } else if (branchdet[0].role == 2) {
              navigate("/HomePage2");
              sessionStorage.setItem("role", "accounts");
            } else if (branchdet[0].role == 3) {
              sessionStorage.setItem("role", "grouphead");
            } else if (branchdet[0].role == 5) {
            }
            // props.dispatchx(
            //   setUser({
            //     branch: branchdet[0].pnEmployeeId,
            //     company: branchdet[0].,
            //   })
            // );
         //   sessionStorage.setItem("employee", encryptData(branchdet));
          });
        })
        .catch(() => {
          setError("Invalid username or password");
        });
    }
  };

  return (
    <Box
  sx={{
    width: "100vw",
    minHeight: "100vh", // Ensures full screen height
    backgroundSize: "cover",
    backgroundPosition: "center",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
  }}>
  
  {/* Centered Login Wrapper */}
  <Box
    sx={{
      width: "80vw",  
      maxWidth: "800px",
      display: "flex",
      flexDirection: { xs: "column", md: "row" }, 
      justifyContent: "center", // Ensures centering of both elements
      alignItems: "center",
      backgroundColor: "white",
      borderRadius: "10px",
      padding: { xs: 2, md: 3 },
      boxShadow: "0px 6px 15px rgba(76, 8, 204, 0.15)",
    }}>
    
    {/* Centered Form Container */}
    <Container
      component="main"
      sx={{
        width: "100%",
        maxWidth: "400px",
        minHeight: "30vh",
        padding: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "center", // Centers the form content
        justifyContent: "center", // Centers vertically
      }}>
     
            <img src={paymicon} // Change this path to your actual image
    alt="Login"
    style={{ width: "60px", height: "60px", marginBottom: "5px" }} // Adjust size as needed
  />
       <Typography
          component="h1"
          variant="h4"
          align="center"
          gutterBottom
          sx={{ color: "#1976D2", fontWeight: "bold" }}>
          Login
        </Typography>
       
       
        {error && (
          <Typography color="error" align="center" gutterBottom>
            {error}
          </Typography>
        )}
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Username"
                variant="outlined"
                value={username}
                onChange={handleUsernameChange}
                sx={{ backgroundColor:'#E3F2FD' , borderRadius: "12px",
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "12px",
                  }, }}
                InputLabelProps={{shrink : true}}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Password"
                variant="outlined"
                type="password"
                value={password}
                onChange={handlePasswordChange}
                sx={{ backgroundColor: "#E3F2FD"  , borderRadius: "12px",
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "12px",
                  }, }}
                InputLabelProps={{shrink : true}}
              />
            </Grid>
            <Grid item xs={12}>
              {/* <TextField
                fullWidth
                label="Password"
                variant="outlined"
                type="password"
                value={password}
                onChange={handlePasswordChange}
                sx={{ backgroundColor: "#f9f9f9" }}
              /> */}
              <select
               
                style={{backgroundColor: "#E3F2FD", height: "55px", width: "320px" , borderRadius: "12px", 
                  
                  padding: "5px", }}
                onChange={(e) => setLoginType(e.target.value)}>
                <option>Select Login Type</option>
                <option>Company</option>
                <option>Branch</option>
                <option>Employee</option>
             
              </select>
            </Grid>
          </Grid>
          
          
          <Button
            type="submit"
            
            variant="contained"
            sx={{
              mt: 3,
              minWidth:"100px", width: "320px",
              lineHeight:"2.25",
              backgroundColor: "#1976D2",
              color: "#fff",
              borderRadius: "12px", 
              "&:hover": { backgroundColor: "#1565C0" },
            }}>
            Login Now
          </Button>
                <Grid>
            <Typography style={{padding:'10px 0 0 0'}}>
              Don't have an account?{' '}
              <a href="/RegisterPage" style={{ color: 'blue', textDecoration: 'none' }}>
                Signup Now
              </a>
            </Typography>
          </Grid>

        </Box>
       
     
    </Container>
    <Box
      sx={{
       // Adjust image container width
        display: "flex",
        justifyContent: "center",
      }}>
      <img
        src={login} // Change this path to your actual image
       
        style={{ width: "90%", height: "50%", borderRadius: "2px" }}
      />
    </Box>
    </Box>
    </Box>
        );
}
const mapStateToProps = (state) => ({ state: state });
const mapDispatchToProps = (dispatch) => ({ dispatch: dispatch });
export default connect(mapStateToProps, mapDispatchToProps)(LoginOthers);
