import { useEffect, useState } from 'react';
import { useNavigate } from "react-router-dom";
import 'bootstrap/dist/css/bootstrap.min.css';
const AUTH_SERVER_URL = "http://localhost:8080";
// const CLIENT_ID = "fpt";
//const CLIENT_SECRET = "dwAK7jjeHZPzb4jGhNdArnUBY3s8RS75"; // Skip if public client or use PKCE
const REDIRECT_URI = "http://localhost:3000";
// const TOKEN_ENDPOINT = `${AUTH_SERVER_URL}/token`;
// const AUTH_ENDPOINT = `${AUTH_SERVER_URL}/auth`;

function HomePage() {
  
  const [accessToken, setAccessToken] = useState(localStorage.getItem("access_token"));
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [listUser, setListUser] = useState(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    console.log("UseEffect")
    if (code) {
      setIsLoading(true);
      console.log(code);
      exchangeCodeForToken(code);
    }
    else {
      // if there's no code and no token in localStorage, redirect to login
      if (!accessToken) {
        redirectToLogin();
      }
    }
  }, [])
  
  useEffect(() => {
    if (accessToken) {
      console.log("Get user list at line 35");
      getUserList(accessToken);
    }
    else{
      redirectToLogin()
    }
  }, [accessToken]);
  function getRealmName() {
    const host = window.location.hostname; // "fpt.nbw.com"
    const realm = host.split('.')[0];      // "fpt"
    return realm;
  }
  const getUserList = async (access_token) => {
    console.log("get User List");
    try {
      const realmName = getRealmName();
      const response = await fetch(`${AUTH_SERVER_URL}/admin/realms/${realmName}/users`, {
        method: "GET",
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${access_token}`
        }
      });
      if(response.ok){
          const data = await response.json();
          setListUser(data);
      }
      else{
        setListUser([]);
      }
      
    }
    catch (err) {
      console.error("Error when fetch userList", err);
      setError('Unexpected error during fetching user list');
      setListUser([]);
    }
  }
  const redirectToLogin = () => {
    const realmName = getRealmName();

    const authUrl = `${AUTH_SERVER_URL}/realms/${realmName}/protocol/openid-connect/auth?scope=openid&response_type=code&client_id=${realmName}&redirect_uri=${encodeURIComponent(
      `${window.location.origin}`
    )}`;

    window.location.href = authUrl;
  };
  function saveRealmTokens(realmName, accessToken, refreshToken, idToken) {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token',refreshToken);
    localStorage.setItem('id_token',idToken);
  }
  const exchangeCodeForToken = async (code) => {
    try {
      console.log("exchange token");
      const realmName = getRealmName();
      console.log(window.location.href);
      const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: window.location.origin,
        client_id: realmName
        //client_secret: CLIENT_SECRET, // optional for public clients
      });

      const response = await fetch(`${AUTH_SERVER_URL}/realms/${realmName}/protocol/openid-connect/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const data = await response.json();
      console.log("get-token");
      console.log(data.access_token);
      if (response.ok) {
        window.history.replaceState({}, document.title, "/");
        saveRealmTokens(realmName, data.access_token, data.refresh_token,data.id_token);
        setAccessToken(data.access_token);
        console.log("Line 87")
        
        console.log("Get user list at line 107");
        // await getUserList(data.access_token);
        
      } else {
        setError(data.error_description || 'Token exchange failed');
      }
    } catch (err) {
      console.error('Token exchange error', err);
      setError('Unexpected error during token exchange');
    } finally {
      setIsLoading(false);
    }
  };
  const handleLogout = async () => {
    try {
      console.log("LogoutUser");
      const realmName = getRealmName();
      const body = new URLSearchParams({
        client_id: realmName,
        refresh_token: localStorage.getItem("refresh_token"),
        //client_secret: CLIENT_SECRET, // optional for public clients
      });
      const response = await fetch(`${AUTH_SERVER_URL}/realms/${realmName}/protocol/openid-connect/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });
      if(response.ok){
          if (localStorage.getItem("access_token")) localStorage.removeItem("access_token");
          if (localStorage.getItem("refresh_token")) localStorage.removeItem("refresh_token");
          setAccessToken(null)
      }
    } catch (error) {

    }
  };
  if (isLoading) {
    return (
      // <div style={containerStyle}>
      //     <div style={cardStyle}>
      //         <h2 style={headingStyle}>Loading...</h2>
      //         <p>Please wait while we process your credential.</p>
      //     </div>
      // </div>
      <p>Please wait while we process your credential.</p>
    );
  }

  return (
    <div style={{ padding: 16 }}>
      {error && (
        <div style={{ marginBottom: 12, color: "crimson" }}>Error: {error}</div>
      )}

      {!accessToken && (
        <div>
          <p>No access token. Redirecting to login...</p>
        </div>
      )}

      {accessToken && (
        <div>
           <button
        onClick={handleLogout}
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          padding: "6px 12px",
          backgroundColor: "#d9534f",
          color: "white",
          border: "none",
          borderRadius: 4,
          cursor: "pointer",
        }}
      >
        Logout
      </button>
          <h1>Welcome to tenant {getRealmName()}</h1>
          <h3>User list</h3>
          {listUser === null ? (
            <p>Loading users...</p>
          ) : listUser.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <table className='table'>
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Firstname</th>
                  <th>Lastname</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                
                {
                listUser.map((u) => (
                  <tr key={u.id}>
                    <td>{u.username}</td>
                    <td>{u.firstName}</td>
                    <td>{u.lastName}</td>
                    <td>{u.email}</td>
                  </tr>
                ))
                }
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default HomePage;
