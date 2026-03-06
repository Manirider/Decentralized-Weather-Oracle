import React from "react";
import ReactDOM from "react-dom/client";
import { ApolloClient, InMemoryCache, ApolloProvider, HttpLink } from "@apollo/client";
import App from "./App";

const SUBGRAPH_URL =
  process.env.REACT_APP_SUBGRAPH_ENDPOINT ||
  "http://localhost:8000/subgraphs/name/weather-oracle-dapp/weather-oracle";

const client = new ApolloClient({
  link: new HttpLink({ uri: SUBGRAPH_URL }),
  cache: new InMemoryCache(),
});

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <ApolloProvider client={client}>
      <App />
    </ApolloProvider>
  </React.StrictMode>
);
