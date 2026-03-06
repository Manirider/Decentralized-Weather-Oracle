import { gql } from "@apollo/client";

export const GET_WEATHER_REPORTS = gql`
  query GetWeatherReports($first: Int = 25, $skip: Int = 0) {
    weatherReports(
      first: $first
      skip: $skip
      orderBy: timestamp
      orderDirection: desc
    ) {
      id
      city
      temperature
      description
      timestamp
      requester
    }
  }
`;

export const GET_REPORTS_BY_CITY = gql`
  query GetReportsByCity($city: String!, $first: Int = 25) {
    weatherReports(
      first: $first
      where: { city: $city }
      orderBy: timestamp
      orderDirection: desc
    ) {
      id
      city
      temperature
      description
      timestamp
      requester
    }
  }
`;

export const GET_REPORT_BY_ID = gql`
  query GetReportById($id: ID!) {
    weatherReport(id: $id) {
      id
      city
      temperature
      description
      timestamp
      requester
      blockNumber
      transactionHash
    }
  }
`;
