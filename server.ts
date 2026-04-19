import dotenv from 'dotenv'
dotenv.config({path : './config.env'});
import mongoose from 'mongoose';
//app posle env var 
import app from './app'
import { Error } from 'mongoose';

//handling uncaught exceptions
process.on('uncaughtException', err => {
    if (err instanceof Error) {
        console.log('unhandled exception');
        console.log(err);
        process.exit(1)
    
    } else {
        console.log('Unhandled exception of non-Error type:', err);
        process.exit(0);   
    }
})


const Stringgg : string = process.env.DATABASE || 'default-connection-string';

mongoose.connect(Stringgg).then(() => console.log('connected to MongoDB'))
  

const port = process.env.PORT || 8000; 

const server = app.listen(port, ()=> {
    console.log(`running on ${port}`);
});

//handling unhandled rejections
process.on('unhandledRejection', (err: unknown) => {
    if (err instanceof Error) {
        
        console.log('unhandled rejection');
        console.log(err);
        server.close(() => {
            process.exit(1)
        })
    } else {
        console.log('Unhandled rejection of non-Error type:', err);
        server.close(() => {
            process.exit(0);
        })
    }
});
