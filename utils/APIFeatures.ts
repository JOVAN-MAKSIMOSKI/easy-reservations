import { Query } from "mongoose";

export class APIFeatures<T> {
    query: Query<T[], T>;
    queryString: Record<string, any>;

    constructor(query: Query<T[], T>, queryString: Record<string, any>) {
        this.query = query;
        this.queryString = queryString;
    }

    filter(){
        const queryObj = { ...this.queryString } as Record<string, any>;
        const excludedFields = ['page', 'sort', 'limit', 'fields'];
        excludedFields.forEach(el => delete queryObj[el]);
        
      
       

        let queryStr = JSON.stringify(queryObj);
        queryStr = queryStr.replace(/\b(gte|gt|lt|lte)\b/g, match => `$${match}`);
       // console.log(JSON.parse(queryStr)); greater or equal, greather than, less than...

       this.query = this.query.find(JSON.parse(queryStr));
      //  let query = TourModel.find(JSON.parse(queryStr));

      return this;
    };

    sorting(){
        if(this.queryString.sort){
            
            const sortBy = Array.isArray(this.queryString.sort) ? this.queryString.sort.join(' ') : String(this.queryString.sort);
            const sorrt = sortBy.split(',').join(' ')
            this.query = this.query.sort(sorrt);

          this.query = this.query.sort(sorrt.trim());
        }
        else{
            this.query = this.query.sort('-createdAt')
        }
        //sort by when it is created -Createdat
        return this;

    };

    limiting(){
        if(this.queryString.fields){
           
           const fieldss = Array.isArray(this.queryString.fields) ? this.queryString.fields.join(' ') : String(this.queryString.fields);
            const fields = fieldss.split('').join(' ')
            this.query = this.query.select(fields);
            this.query = this.query.sort(fields.trim());
        }
        else{
            this.query = this.query.select('-__v')
        }

        return this;

        
    }

    pagination(){
        const page: number = this.queryString.page ? +this.queryString.page : 1;
        const limit = this.queryString.limit ? +this.queryString.limit : 100;
        const skip = (page - 1) * limit;
        this.query = this.query.skip(skip).limit(limit)

       

        return this;

    }
}
