import {app} from "./app.js";
import {backendPort} from "./config/env.js";
import {connectDB} from "./config/db.js";
import {createUserTable} from "./model/createUserTable.js";
import {createCredentialTable} from "./model/createCredentialTable.js";
import {createRoleTable} from "./model/createRoleTable.js";
import {createUserRoleTable} from "./model/createUserRoleTable.js";
import {createSessionTable} from "./model/createSessionTable.js";
import {createRefreshTokenTable} from "./model/createRefreshTokenTable.js";
import {createEmailVerificationTable} from "./model/createEmailVerificationTable.js";
import {createPasswordResetTable} from "./model/createPasswordResetTable.js";

const startServer = async ()=>{
    try {
        //Connect to PostgreSQL
        await connectDB();

        //Create tables in database
        await createUserTable();
        await createCredentialTable();
        await createRoleTable();
        await createUserRoleTable();
        await createSessionTable();
        await createRefreshTokenTable();
        await createEmailVerificationTable();
        await createPasswordResetTable();

        //Start the express server
        app.listen(backendPort, ()=>{
            console.log("Server is running on Port " + backendPort);
        });

    } catch (err) {
        console.log("Server statup failed: ", err);
        process.exit(1);
    }
};


startServer();